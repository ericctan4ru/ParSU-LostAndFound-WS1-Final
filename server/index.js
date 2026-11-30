const express = require('express');
const cors = require('cors');
const { pool } = require('./db');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

const configuredOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    // CLI tools without an Origin header are okay. Browsers must be allowlisted.
    if (!origin || configuredOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
}));

const validId = (value) => /^\d+$/.test(String(value)) && Number.isSafeInteger(Number(value)) && Number(value) > 0;

function validation(body) {
  const errors = {};
  const clean = {};
  const lengths = { item_name: 120, description: 255, found_place: 150 };
  for (const [field, max] of Object.entries(lengths)) {
    const value = body[field];
    if (typeof value !== 'string' || !value.trim()) errors[field] = 'This field is required.';
    else if (value.trim().length > max) errors[field] = `Maximum ${max} characters.`;
    else clean[field] = value.trim();
  }
  for (const field of ['category_id', 'location_id', 'finder_id', 'received_by']) {
    if (!validId(body[field])) errors[field] = 'Please choose a valid option.';
    else clean[field] = Number(body[field]);
  }
  const found = body.found_at;
  if (typeof found !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?$/.test(found)) {
    errors.found_at = 'Enter a valid date and time.';
  } else {
    const parsed = new Date(`${found.slice(0, 16)}:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0,16) !== found.slice(0,16)) {
      errors.found_at = 'Enter a real date and time.';
    } else clean.found_at = found.replace('T', ' ').slice(0, 19);
  }
  return { clean, errors };
}

function handleError(res, err, operation = 'save') {
  if (err.code === '23503') {
    return res.status(operation === 'delete' ? 409 : 400).json({
      error: operation === 'delete'
        ? 'This item has related claims/releases, so the database protects it from deletion.'
        : 'A selected category, location, finder, or staff record does not exist.'
    });
  }
  if (err.code === '23505') return res.status(409).json({ error: 'A unique database value already exists.' });
  if (['23514', '23502', '22P02', '22007', '22008'].includes(err.code)) {
    return res.status(400).json({ error: 'Invalid information. Check the submitted fields.' });
  }
  console.error('Database/API error:', err.code || err.message); // Never log connection string
  return res.status(500).json({ error: 'Server error. Please retry or contact your group.' });
}

app.get('/', (req, res) => res.json({ app: 'ParSU-LostAndFound Express API', routes: ['/api/health', '/api/items', '/api/lookups'] }));
app.get('/api/health', async (req, res) => {
  try { await pool.query('SELECT 1 AS ok'); res.json({ ok: true, database: 'connected' }); }
  catch (err) { handleError(res, err); }
});

app.get('/api/lookups', async (req, res) => {
  try {
    const [categories, locations, finders, staff] = await Promise.all([
      pool.query('SELECT category_id AS id, category_name AS name FROM categories ORDER BY category_name'),
      pool.query('SELECT location_id AS id, location_name AS name FROM storage_locations ORDER BY location_name'),
      pool.query('SELECT finder_id AS id, full_name AS name FROM finders ORDER BY full_name'),
      pool.query('SELECT staff_id AS id, full_name AS name FROM staff ORDER BY full_name')
    ]);
    res.json({ categories: categories.rows, locations: locations.rows, finders: finders.rows, staff: staff.rows });
  } catch (err) { handleError(res, err); }
});

app.get('/api/summary', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT COUNT(*)::integer AS total,
        COUNT(*) FILTER (WHERE item_status = 'Stored')::integer AS stored,
        COUNT(*) FILTER (WHERE item_status = 'Released')::integer AS released
      FROM v_item_overview
    `);
    res.json(result.rows[0]);
  } catch (err) { handleError(res, err); }
});

app.get('/api/items', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0,120) : '';
  const category = !req.query.category ? null : Number(req.query.category);
  const status = ['Stored','Released'].includes(req.query.status) ? req.query.status : 'All';
  if (category !== null && !validId(category)) return res.status(400).json({ error: 'Invalid category filter.' });
  try {
    const result = await pool.query(`
      SELECT item_id, item_name, description, found_at, found_place,
             category_id, category_name, location_id, location_name, item_status
      FROM v_item_overview
      WHERE ($1 = '' OR item_name ILIKE '%' || $1 || '%'
        OR description ILIKE '%' || $1 || '%' OR found_place ILIKE '%' || $1 || '%')
        AND ($2::integer IS NULL OR category_id = $2)
        AND ($3 = 'All' OR item_status = $3)
      ORDER BY found_at DESC, item_id DESC
    `, [q, category, status]);
    res.json({ items: result.rows, total: result.rowCount });
  } catch (err) { handleError(res, err); }
});

app.get('/api/items/:id', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid item ID.' });
  try {
    const result = await pool.query(`
      SELECT v.*, f.full_name AS finder_name, s.full_name AS receiver_name
      FROM v_item_overview v
      JOIN finders f ON f.finder_id = v.finder_id
      JOIN staff s ON s.staff_id = v.received_by
      WHERE v.item_id = $1
    `, [Number(req.params.id)]);
    if (!result.rows.length) return res.status(404).json({ error: 'Item not found.' });
    res.json(result.rows[0]);
  } catch (err) { handleError(res, err); }
});

app.post('/api/items', async (req, res) => {
  const {clean, errors} = validation(req.body || {});
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Please correct the highlighted fields.', fields: errors });
  try {
    const result = await pool.query(`
      INSERT INTO items (item_name, description, category_id, location_id, finder_id,
                         received_by, found_at, found_place)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING item_id
    `, [clean.item_name,clean.description,clean.category_id,clean.location_id,
        clean.finder_id,clean.received_by,clean.found_at,clean.found_place]);
    res.status(201).json({ item_id: result.rows[0].item_id, message: 'Item added successfully.' });
  } catch (err) { handleError(res, err); }
});

app.put('/api/items/:id', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid item ID.' });
  const {clean, errors} = validation(req.body || {});
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Please correct the highlighted fields.', fields: errors });
  try {
    const result = await pool.query(`
      UPDATE items SET item_name=$1, description=$2, category_id=$3, location_id=$4,
        finder_id=$5, received_by=$6, found_at=$7, found_place=$8
      WHERE item_id=$9 RETURNING item_id
    `, [clean.item_name,clean.description,clean.category_id,clean.location_id,
        clean.finder_id,clean.received_by,clean.found_at,clean.found_place,Number(req.params.id)]);
    if (!result.rows.length) return res.status(404).json({ error: 'Item not found.' });
    res.json({ item_id: result.rows[0].item_id, message: 'Item updated successfully.' });
  } catch (err) { handleError(res, err); }
});

app.delete('/api/items/:id', async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ error: 'Invalid item ID.' });
  try {
    const result = await pool.query('DELETE FROM items WHERE item_id=$1 RETURNING item_id', [Number(req.params.id)]);
    if (!result.rows.length) return res.status(404).json({ error: 'Item not found.' });
    res.json({ message: 'Item deleted successfully.' });
  } catch (err) { handleError(res, err, 'delete'); }
});

app.use((req, res) => res.status(404).json({ error: 'API route not found.' }));
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && 'body' in err) return res.status(400).json({error:'Invalid JSON.'});
  if (err.message === 'Origin not allowed by CORS') return res.status(403).json({error:'Origin not allowed.'});
  console.error('Unexpected API error:', err.message);
  res.status(500).json({error:'Unexpected server error.'});
});

// Vercel detects and deploys this Express entry file as a Node.js Function.
module.exports = app;

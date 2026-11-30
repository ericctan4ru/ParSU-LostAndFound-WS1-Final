-- Run these read-only checks in Supabase SQL Editor after import.
-- (1) Confirm 8 tables (does not count views).
SELECT table_name FROM information_schema.tables
 WHERE table_schema='public' AND table_type='BASE TABLE'
 ORDER BY table_name;

-- (2) Confirm original baseline data and added realistic demo records.
SELECT 'categories' AS relation, COUNT(*) AS rows FROM categories
UNION ALL SELECT 'storage_locations', COUNT(*) FROM storage_locations
UNION ALL SELECT 'staff', COUNT(*) FROM staff
UNION ALL SELECT 'finders', COUNT(*) FROM finders
UNION ALL SELECT 'claimants', COUNT(*) FROM claimants
UNION ALL SELECT 'items', COUNT(*) FROM items
UNION ALL SELECT 'claims', COUNT(*) FROM claims
UNION ALL SELECT 'releases', COUNT(*) FROM releases;

-- (3) Web list and status (before any new CRUD actions).
SELECT item_id, item_name, category_name, location_name, item_status
FROM v_item_overview ORDER BY item_id DESC;

-- (4) Prove summary totals agree with the React page.
SELECT COUNT(*) AS total,
 COUNT(*) FILTER (WHERE item_status='Stored') AS stored,
 COUNT(*) FILTER (WHERE item_status='Released') AS released
FROM v_item_overview;

-- (5) Verify no multiple approved claims (should return 0 rows).
SELECT item_id, COUNT(*) FROM claims WHERE decision='Approved'
 GROUP BY item_id HAVING COUNT(*)>1;

-- (6) Verify primary key and FK names.
SELECT tc.table_name, tc.constraint_name, tc.constraint_type
FROM information_schema.table_constraints tc
WHERE tc.table_schema='public' AND tc.table_name IN ('items','claims','releases')
ORDER BY tc.table_name,tc.constraint_type;

-- (7) If you created a new item, verify that latest row exists.
SELECT item_id, item_name, description, found_at, found_place
FROM items ORDER BY item_id DESC LIMIT 5;

-- (8) If editing the new item, verify its updated values in v_item_overview.
SELECT item_id, item_name, category_name, location_name, item_status
FROM v_item_overview ORDER BY item_id DESC LIMIT 5;

-- (9) Confirm auto-increment sequence is ready after imported explicit IDs.
SELECT pg_get_serial_sequence('items','item_id') AS items_identity_sequence;

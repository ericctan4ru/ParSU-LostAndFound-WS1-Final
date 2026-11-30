# Fast final-defense guide (about 12 minutes)

## Suggested timing
- 0:00–1:00: Problem, major table choice, architecture (React → Express → Supabase).
- 1:00–3:00: Explain 8-table PostgreSQL migration, 17 item records, 8 editable columns, original FK relationships.
- 3:00–8:00: Demo **hosted** list/search/category filter/status filter → view → add → edit → delete a **new unclaimed** item.
- 8:00–9:30: Directly test API validation (invalid POST), show friendly errors and protected delete (item #101 with claim history, should be HTTP 409).
- 9:30–10:30: Refresh hosted direct detail URL `/items/103`; resize browser to 360px; try keyboard Tab/Enter.
- 10:30–12:00: Teacher Q&A; show SQL editor, GitHub README, and how frontend accesses API.

## What to point at in VS Code
- `client/src/App.jsx`: React components, `useEffect`, form state, `fetch` abstraction and Router routes.
- `client/src/api.js`: the one place React calls Express via `VITE_API_URL`; **no Supabase anon key**.
- `server/index.js`: GET/POST/PUT/DELETE endpoints, server-side validation, error codes.
- `server/db.js`: `pg.Pool` and secret `DATABASE_URL` (name only, never its value).
- `database/supabase_schema.sql`: `items` PK and 4 FKs, `claims` composite PK, `releases` FK, triggers.
- `client/vercel.json`: deep link fallback.

## Short Q&A
**Why React?** It updates the item list and forms without reloading the page.

**Why Express, not Supabase directly in React?** Sir requires a custom API, and Express handles validation and safe SQL queries.

**What does GET/POST/PUT/DELETE do?** List/view, create, update, delete.

**How did you prevent SQL injection?** Every external value is passed separately in `$1`, `$2`, etc. to `pg` rather than joined into the SQL string.

**Why are some items not deletable?** PostgreSQL foreign keys protect claim history and release transactions.

**What changed in the migration?** MySQL `AUTO_INCREMENT` became PostgreSQL identity, MySQL `ENUM` became VARCHAR + CHECK, and MySQL triggers were rewritten as PL/pgSQL. Eight entities and their data relationships were preserved.

**What are loading/empty/error states?** A loading spinner during fetch; no-results message when filtered list is empty; an error alert when API fails; success banner when adding/updating/deleting.

**What is a direct link?** A hosted route like `/items/103`. The Vite SPA rewrite handles browser refresh instead of a 404.

## Demo data
For the CREATE/EDIT/DELETE sequence use *a new item* (not #101 or #103):
- Item name: Demo Calculator for WS1
- Description: Black calculator with a small blue sticker
- Category: Calculator
- Location: Security Cabinet A
- Finder: Marco Villanueva
- Receiving staff: Guard Reyes
- Found place: Computer Laboratory
- Date/time: current campus time

After saving, search `Demo Calculator`, View, Edit its name to `Demo Calculator - Updated`, then Delete. Use keyboard focus as required. For the FK restriction demo, try DELETE on item 101 (has claims), then cancel/observe the API 409.

## Direct API check without secrets
- GET: `https://YOUR-API.vercel.app/api/items`
- GET: `https://YOUR-API.vercel.app/api/items/101`
- GET: `https://YOUR-API.vercel.app/api/summary`
- GET: `https://YOUR-API.vercel.app/api/health`

To demonstrate API validation, use browser DevTools or a local API client to POST `{}` to `/api/items` with `Content-Type: application/json`. Expect HTTP 400 and a `fields` object. Never include credentials in screenshots.

## Critical defense reminders
- Only demo from the public Vercel client URL; localhost is for development.
- Check Supabase is active the day before the defense.
- Both Vercel deployments must be green; check that `FRONTEND_ORIGIN` is correct on the server and `VITE_API_URL` is correct on the client.
- Empty and error handling should be shown, not faked.
- Keep `.env` out of Git; do not share passwords or URLs containing passwords.

# ParSU-LostAndFound — WS1 Final Project

**Full title:** ParSU-LostAndFound: Campus Property Logging and Ownership Verification System  
**Course:** Web Systems and Technologies 1 (WS1), BSIT 3B  
**School:** Partido State University — Goa Campus  
**Members:** Mia R. Casiño and Eric P. Tanay  
**Live React URL:** `ADD_CLIENT_VERCEL_URL_HERE`  
**Live Express API:** `ADD_SERVER_VERCEL_URL_HERE/api/health`  
**GitHub repository:** `ADD_GITHUB_REPO_URL_HERE`

> These URLs are placeholders, **not** actual deployments. Replace after deploying both projects.

## 1. About the app
A full-stack campus found-item registry based on our original Database project. Staff can **list, search, filter, view details, add, edit, and delete** found items. The interface is built with React; Express implements all CRUD and data validation, and PostgreSQL in Supabase stores the data. The React app has **no direct database connection**.

**Major table:** `items` — eight editable fields: `item_name`, `description`, `category_id`, `location_id`, `finder_id`, `received_by`, `found_at`, and `found_place`. The initial Supabase dataset contains **17 realistic, fictional item records**, plus related category, storage, staff, finder, claim, and release records.

**Business rule:** Items referenced by claims/releases **cannot be deleted**; the API catches the PostgreSQL FK violation and returns HTTP 409 with a helpful message. For the defense, delete a *freshly added, unclaimed* test item.

## 2. Stack and architecture
- **Client:** React, React Router, Vite, responsive CSS
- **API:** Node.js, Express, `pg`, CORS, validation
- **Database:** Supabase-hosted PostgreSQL (8 tables, FK constraints, SQL triggers, views)
- **Hosting:** two separate Vercel projects, one with root directory `client`, another `server`
- **Security:** all writes run in Express using `$1, $2, ...` SQL placeholders; `.env` is ignored; the DB connection string is **server-only**.

```text
Browser → React (Vercel client)
           ↓ HTTPS fetch /api/items
         Express API (Vercel server)
           ↓ pg parameterized SQL
         PostgreSQL (Supabase)
```

## 3. Project structure
```text
client/
  src/App.jsx             React routes, CRUD screens and states
  src/api.js              fetch wrapper and API error handling
  src/style.css           responsive and accessible styling
  public/parsu-logo.png   original project brand image
  vercel.json             SPA deep-link fallback
  .env.example            public VITE_API_URL example
server/
  index.js                Express routes, validation, parameterized SQL
  db.js                   pg Pool (server-side only)
  dev.js                  starts local Express server
  .env.example            SERVER-ONLY DATABASE_URL template
database/
  mysql_original_schema.sql  group original MySQL schema
  mysql_original_seed.sql    group original 5-item seed
  mysql_extra_demo_rows.sql optional fresh-MySQL demo extension
  db_project.sql            reproducible combined MySQL project snapshot
  supabase_schema.sql       eight-table PostgreSQL conversion + constraints
  supabase_seed.sql         17 fictional item rows + original claim/release examples
  verification.sql         SELECT queries for database checking
reference/docs/            preserved original design materials
```

## 4. Prerequisites
- Node.js **20+** and npm, VS Code
- Free Supabase, Vercel, and GitHub accounts
- Your project extracted to a normal folder (do not open directly inside ZIP)

### Create your database in Supabase
1. Open [Supabase](https://supabase.com/dashboard), create a new project, and save your **database password privately**. Use the **SQL Editor**.
2. Copy/paste/run `database/supabase_schema.sql` **once in an empty project**. It creates 8 tables, the item overview view, foreign keys, trigger rules, and restrictions on direct public roles.
3. Copy/paste/run `database/supabase_seed.sql` **once**. The sample data contains 17 item records (IDs 101–117), 3 historical claims, 1 release, and lookup data. It resets identity sequences so the next inserted item gets a fresh ID.
4. Run `database/verification.sql` to confirm the 8 tables and row counts. If you have already imported data, **do not run the seed again**.
5. In Supabase, use **Connect → Transaction pooler** (port **6543**). Copy the connection string that contains your project, username, password, and `sslmode=require`. Do not use the frontend project URL or anon key as the Express database connection.

**Note about the Database course's original data:** `db_project.sql` reproduces the supplied group's original MySQL schema and five-item seed, plus a final-project **12-row extension**. It is **not** a live mysqldump from your current XAMPP installation. If your current MySQL database has extra calculator/claim test records, export a fresh *sanitized* database before claiming that row counts are identical. Do not overwrite your working MySQL DB with this file. The new PostgreSQL seed and the combined MySQL snapshot both use the same 17-item classroom dataset.

### Start the Express API locally
Open the VS Code terminal at the project root:
```powershell
cd server
npm install
Copy-Item .env.example .env
```
Edit `server/.env` and replace `DATABASE_URL` with the private Supabase transaction pooler connection string. Keep `FRONTEND_ORIGIN=http://localhost:5173`, then run:
```powershell
npm run dev
```
Check: [http://localhost:3001/api/health](http://localhost:3001/api/health) should say `{ "ok": true, "database": "connected" }`.

If your Supabase DB password contains `@`, `#`, `%`, `?`, or `/`, use URL encoding in the connection string. Never paste a password in GitHub, ChatGPT, Classroom, or screenshots.

### Start React locally
Open a **second** VS Code terminal at the project root:
```powershell
cd client
npm install
Copy-Item .env.example .env
npm run dev
```
Visit [http://localhost:5173](http://localhost:5173). Try list, search, filters, details, add, edit, delete. Keep the API terminal running.

**Mac/Linux:** replace `Copy-Item` with `cp`.

## 5. API routes (all backed by Express and SQL)
| Method | URL | Purpose |
|---|---|---|
| GET | `/api/health` | Test Supabase connection |
| GET | `/api/lookups` | Categories, storage locations, finders, staff dropdowns |
| GET | `/api/summary` | Counts for total, stored, released |
| GET | `/api/items?q=&category=&status=` | List, search, filter |
| GET | `/api/items/:id` | View complete item |
| POST | `/api/items` | Add an item, HTTP 201 |
| PUT | `/api/items/:id` | Edit an item |
| DELETE | `/api/items/:id` | Delete an unreferenced item, or HTTP 409 |

Example POST body (do not send invalid references):
```json
{
  "item_name": "Demo Black Calculator",
  "description": "Black calculator with blue sticker",
  "category_id": 5,
  "location_id": 1,
  "finder_id": 2,
  "received_by": 1,
  "found_at": "2026-11-29T10:30",
  "found_place": "Computer Laboratory"
}
```

### Validation and feedback
- Browser: required fields, input type/date, field length limits, and delete confirmation
- Express: checks string values, correct date/time, valid positive lookup IDs, exact max lengths
- PostgreSQL: CHECK/NOT NULL, FK constraints, unique claim-approval index, triggers
- UI: loading, empty, server errors, success banners, responsive mobile design, keyboard focus states

## 6. Deploy to Vercel — two separate projects
**First deploy the API:**
1. Create a public/private GitHub repository and push the project files. Make sure `.env` and `config.local.php` are NOT present.
2. In [Vercel](https://vercel.com/new), select **Add New Project**, import the repository, and choose **Root Directory = `server`**. Vercel detects Express through `server/index.js`.
3. Add Environment Variables **in the Vercel API project settings**:
   - `DATABASE_URL` = private Supabase **transaction pooler** PostgreSQL URL
   - `FRONTEND_ORIGIN` = temporarily `http://localhost:5173` (replace after client deploy)
4. Deploy, then open `https://YOUR-API.vercel.app/api/health` and verify `{ "ok": true, "database": "connected" }`.
5. If Vercel cannot identify Express automatically, check the Root Directory really is `server` and review the Vercel framework detection and build logs. See [Express on Vercel](https://vercel.com/docs/frameworks/backend/express).

**Then deploy React:**
1. Import the **same GitHub repository a second time** as a separate Vercel project with **Root Directory = `client`**.
2. Select Framework Preset **Vite** (should be detected); Build Command `npm run build`, Output Directory `dist` (the defaults for Vite).
3. Add the `VITE_API_URL` environment variable to the **React** Vercel project: `https://YOUR-API.vercel.app` (no `/api`, no trailing slash).
4. Deploy. The `client/vercel.json` SPA rewrite ensures `/items/103` loads even when you refresh the page.
5. Return to the **API Vercel project** and set `FRONTEND_ORIGIN` to your deployed frontend origin (example: `https://YOUR-CLIENT.vercel.app`). Redeploy the **API** to apply the environment variable.
6. Test everything again on the **HOSTED URL**, not on localhost.

**Vercel deployment note:** Unlike older tutorials, Vercel now supports zero-configuration Express entrypoints. Folder or config filenames in YouTube examples may differ. Use this repository's actual `server/index.js`, plus its own deployment settings.

## 7. Defense checklist (Section 10)
- [ ] Original DB project documented in `database/db_project.sql`
- [ ] PostgreSQL schema imported, and `items` has **17 realistic rows and eight editable fields**
- [ ] List, search, category filter, status filter, and item detail view work
- [ ] Add, edit, delete an unclaimed item **without page reload**
- [ ] Browser and API reject invalid data (test direct POST using an API client)
- [ ] Loading, no-results, server-error, and success feedback work
- [ ] App usable at **360 px** screen width and with keyboard only
- [ ] Every dynamic SQL value uses **`$1, $2` placeholders**
- [ ] `.env` absent from GitHub, `.env.example` present
- [ ] PostgreSQL identity counters reset; confirm `MAX(item_id)` after import
- [ ] Two successful Vercel deployments, publicly working CRUD
- [ ] Refresh a direct link like `/items/103` on React Vercel deployment
- [ ] README links to actual live URL, backend URL, repo, setup steps, and test evidence
- [ ] Both members have Git commits and each completes an honest 200–300 word reflection

**Potential discrepancy:** Instructor Section 7 README content has not yet been supplied to us. Double-check that section for any extra required headings or evidence.

## 8. Known limitations / scope
- This WS1 project intentionally focuses **only on full CRUD for ITEMS**. Claims/releases data are migrated to preserve relationships and demonstrate deletion restrictions; new claim/release forms remain in the original PHP Database-course project.
- This is a **classroom demo**, not a production office service. No login/authorization is implemented in the new WS1 client/API. Do not put real student contact information, IDs, or ownership proof into a publicly writable hosted database. Add authorization before real-world use.
- All data in supplied seeds are fictional. The `item_status` is calculated from the `releases` table, not stored as a duplicate column in ITEMS.
- We cannot verify your personal Supabase connection, Vercel deployments, or GitHub commits without the actual authenticated accounts. Test those with your group.

## 9. Group work and reflection
Both groupmates should understand and contribute commits. Suggested division: one works on React components, UI validation, responsive layout; the other works on API/SQL migration/deployment. **Both** must be able to explain how GET/POST/PUT/DELETE work end-to-end.

Each person writes **their own 200–300 word reflection** mentioning actual contributions, problems encountered, fixes, and learnings. Do not submit the same reflection for both members.

## 10. Credits
- Original project concept, MySQL schema/seed, and design: group members
- Final React/Express migration starter: built from the supplied original project and the instructor's provided Section 6/10 screenshots
- Official hosting references: [Vercel Express](https://vercel.com/docs/frameworks/backend/express), [Vercel Vite SPA](https://vercel.com/docs/frameworks/frontend/vite), [Supabase database connection](https://supabase.com/docs/guides/database/connecting-to-postgres)

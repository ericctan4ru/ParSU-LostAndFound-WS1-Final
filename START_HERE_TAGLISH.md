# START HERE — ParSU-LostAndFound WS1 Final

Ito ang **new React + Express version**. HINDI ito kapalit ng working PHP/XAMPP app mo. Keep that original safe.

## What is already prepared
- React pages: found item list/search/filter, view, add, edit, delete confirmation, status badges, loading/errors/success, mobile layout
- Express API: `/api/items`, `/api/items/:id`, `/api/lookups`, `/api/summary`, `/api/health`
- Supabase PostgreSQL scripts: 8 tables, preserved claim/release rules, 17 fictional item rows
- Vercel setup: **two different projects** (`server` and `client`)
- README, original MySQL snapshot, SQL verification, defense notes

## Step 1 — Unzip and open in VS Code
1. Download this new ZIP and extract it to a normal folder (e.g. `Documents/ParSU_LostAndFound_WS1_Final`).
2. Right-click the extracted folder → Open with Code (or VS Code File → Open Folder).
3. You should see `client`, `server`, `database`, `README.md`.
4. Make sure Node.js 20+ is installed. In VS Code Terminal, run `node -v` and `npm -v`.

## Step 2 — Create Supabase project
1. Sign in: https://supabase.com/dashboard
2. Click **New Project**, choose project name, region, and create a **private database password**. Do not send it to anyone.
3. Open **SQL Editor** → New query → paste `database/supabase_schema.sql` → Run (once).
4. New query → paste `database/supabase_seed.sql` → Run (once).
5. Run `database/verification.sql`. Check 8 tables and 17 items.
6. Project → **Connect** → choose **Transaction pooler** (port 6543) → copy the PostgreSQL connection string privately.

## Step 3 — Run API in VS Code
In a VS Code terminal (from extracted project root):
```powershell
cd server
npm install
Copy-Item .env.example .env
```
Open `server/.env`. Replace `DATABASE_URL=` with the actual **private pooler connection URL**. Keep `FRONTEND_ORIGIN=http://localhost:5173`. Then:
```powershell
npm run dev
```
Test `http://localhost:3001/api/health`. It should return `ok: true` and `database: connected`.

## Step 4 — Run React (second terminal)
In a NEW terminal at project root:
```powershell
cd client
npm install
Copy-Item .env.example .env
npm run dev
```
Open `http://localhost:5173` and try Search → View → Add → Edit → Delete. You can use a newly added test item for DELETE; **do not delete items #101 or #103**, which have claims and release references.

## Step 5 — Push safe files to GitHub
- Review `.gitignore` and **make sure `server/.env` and `client/.env` are not committed**.
- Push the project folder including `client`, `server`, `database`, docs, and README.
- `npm install` creates `package-lock.json`. Keep both generated lock files in Git if present.
- Both members should make their own meaningful Git commits.

## Step 6 — Make TWO Vercel projects
**Project A:** Import repo, choose root `server`; set **server-only** `DATABASE_URL` in Environment Variables. Deploy API. Test `/api/health`.

**Project B:** Import same repo, choose root `client`, framework Vite. Set `VITE_API_URL` to `https://YOUR-API.vercel.app` (NO `/api` suffix). Deploy React.

**Then** go back to Project A (server) → set `FRONTEND_ORIGIN` to exact React Vercel URL → redeploy server. Open React Vercel URL and test full CRUD there. Deep-link `/items/103` and refresh.

## Step 7 — Finish submission
1. Replace 3 placeholder links in `README.md` with the actual React URL, API URL, GitHub URL.
2. Check Section 10 list in README. Make sure mobile width 360px and validation are shown.
3. Prepare 200–300 word **individual** reflections for EACH member (must reflect real contributions).
4. Before defense, sign in to Supabase dashboard and ensure database is not paused.

**If something fails:** Send the exact error message or screenshot with the step number, but never send your `.env` or database connection string. We'll troubleshoot one step at a time.

**Important:** In the ZIP you gave, the original MySQL `seed.sql` contained only 5 items. The new demo dataset has 17. Your actual local MySQL DB may include additional test records that are NOT in the seed file. The new database is seeded from the submitted ZIP, not automatically synced with your laptop's running XAMPP DB. If Sir wants matching counts with your latest XAMPP data, export a sanitized SQL copy separately and reconcile the records first.

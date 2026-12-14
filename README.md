# ParSU Lost-and-Found

**Web Systems 1 Final Project**  
**School:** Partido State University – Goa Campus  
**Course/Section:** BSIT 3B  
**Group members:** Mia R. Casiño and Eric P. Tanay

## About the project

ParSU Lost-and-Found is a simple website for keeping records of items found around the campus. We based it on our previous Database project and focused on the `items` table for our Web Systems 1 final requirement.

Instead of checking records one by one, users can search for an item, filter the list, and view its details. The website also lets us add new item records, update existing information, and delete records when allowed by the database.

## Team members and roles

| Member | Role | Responsibilities |
|---|---|---|
| Mia R. Casiño | Frontend Developer | React interface, item forms, search, filters, and responsive layout |
| Eric P. Tanay | Backend and Database Developer | Express API, PostgreSQL integration, database queries, and validation |
| Both members | Project Collaboration | Testing, frontend-backend integration, documentation, and deployment checking |

## Live project

- **Website:** https://par-su-lost-and-found-ws-1-final.vercel.app/
- **API health check:** https://parsu-lostfound-api.vercel.app/api/health
- **GitHub repository:** https://github.com/ericctan4ru/ParSU-LostAndFound-WS1-Final

## Features

- View the list of found items and their details
- Search by item name, description, or place found
- Filter items by category and status
- Add a new found-item record
- Edit the information of an existing item
- Delete an item that has no related claim or release record
- View basic counts for total, stored, and released items
- Show messages for successful actions and form errors

## Major database table

The main table used for the CRUD requirement is `items`.

| Column | Data Type | Rules |
|---|---|---|
| item_id | INTEGER | Primary Key, auto-generated |
| category_id | INTEGER | Foreign Key, required |
| location_id | INTEGER | Foreign Key, required |
| finder_id | INTEGER | Foreign Key, required |
| received_by | INTEGER | Foreign Key, required |
| item_name | VARCHAR(120) | Required, cannot be blank |
| description | VARCHAR(255) | Required, cannot be blank |
| found_at | TIMESTAMP | Required |
| found_place | VARCHAR(150) | Required, cannot be blank |
| created_at | TIMESTAMP | Required, defaults to current timestamp |

The foreign keys connect each item to its category, storage location, finder, and receiving staff member.

The database also prevents deleting an item that has related claim or release records. The `item_id` is automatically generated, while `created_at` uses the current timestamp by default.

## Technologies used

- **React and Vite** – website interface
- **Node.js and Express** – backend API and validation
- **Supabase PostgreSQL** – database
- **Vercel** – hosting for the frontend and backend
- **GitHub** – source code repository

The React website sends requests to the Express API. The API handles the database queries and connects to Supabase. We deployed the frontend and backend as two separate Vercel projects.

## API routes

The Express backend provides the following endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Checks the API and database connection |
| GET | `/api/lookups` | Retrieves categories and other lookup data |
| GET | `/api/summary` | Retrieves item summary counts |
| GET | `/api/items` | Retrieves the item list with search and filters |
| GET | `/api/items/:id` | Retrieves one item by ID |
| POST | `/api/items` | Adds a new item |
| PUT | `/api/items/:id` | Updates an existing item |
| DELETE | `/api/items/:id` | Deletes an item when database rules allow it |

The API uses parameterized SQL queries when communicating with PostgreSQL.

## Changes from the original Database project

We based this application on our previous Lost-and-Found Database project. We retained the main item records and related tables while adapting the database and application for the Web Systems 1 requirements.

The main changes include:

- Converted the database from MySQL to PostgreSQL using Supabase.
- Updated auto-incrementing primary keys to PostgreSQL identity columns.
- Updated date and time fields to PostgreSQL timestamp types.
- Adapted SQL queries and parameter placeholders for PostgreSQL.
- Added an Express API to handle database operations.
- Added a React interface for searching, viewing, adding, editing, and deleting item records.
- Added database validation and constraints to protect related records.

These changes allowed us to connect our database project to a working web application.

## Project folders

- `client/` – React pages, forms, styling, and API requests
- `server/` – Express routes and PostgreSQL connection
- `database/` – SQL schema, sample data, and verification queries
- `docs/` – testing and defense notes
- `reference/` – design files from our earlier project

## Running the project locally

You need Node.js, npm, and a Supabase PostgreSQL database.

**1. Set up the database.** For a new, empty Supabase project, run `database/supabase_schema.sql` and then `database/supabase_seed.sql` using the SQL Editor. The sample data originally includes 17 found items. Do not run the seed again if your database already contains the records.

**2. Start the backend.** Open a terminal in the `server` folder and run:

```powershell
npm.cmd install
Copy-Item .env.example .env
```

In `server/.env`, set `DATABASE_URL` to your own Supabase PostgreSQL connection string, and set `FRONTEND_ORIGIN=http://localhost:5173`. Use the SSL certificate settings required by your Supabase connection. Keep this file private.

Then run:

```powershell
npm.cmd run dev
```

Check `http://localhost:3001/api/health` to confirm the database connection.

**3. Start the frontend.** In another terminal, open the `client` folder and run:

```powershell
npm.cmd install
Copy-Item .env.example .env
npm.cmd run dev
```

Make sure `client/.env` contains `VITE_API_URL=http://localhost:3001`, then open `http://localhost:5173`.

## Testing

We tested the project locally and on the deployed website. Search, filters, viewing item details, adding, editing, and deleting a test item worked. We also checked that the changes stayed saved after refreshing the page.

The database prevents deleting items that are already connected to claim or release records. For the CRUD demo, we use a newly added sample item.

## Application screenshots

### Desktop List View

![Desktop List View](docs/screenshots/desktop-list.png)

### Add/Edit Item Form

![Add/Edit Item Form](docs/screenshots/item-form.png)

### Mobile Responsive View

![Mobile View](docs/screenshots/mobile-view.png)

## Note

This React version focuses on the found-item CRUD module. The claim approval and release features from our earlier PHP project are not included here. It also does not have staff login yet, so the deployed version is intended only for a classroom demo with fictional data, not real student information.

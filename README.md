# CareerPipeline

A local-first job application tracker, built as an educational full-stack portfolio project with React, Node.js, and SQLite. It helps a job seeker manage applications and follow-up dates in one workspace.

## Features

- Save, search, edit, and delete opportunities.
- Move records through a validated application lifecycle; inspect timestamped stage history.
- Filter by stage, priority, and follow-up window.
- Calculate total opportunities, submissions, active applications, and due follow-ups with SQL.
- Export the current filters to CSV, with formula-injection mitigation.
- Store all records locally in SQLite; no external API keys needed.

## Quick start

Requires Node.js 24+ with its built-in `node:sqlite` module and npm.

```bash
npm ci
npm test
npm run build
npm start
```

Open <http://127.0.0.1:8080>. The initial database contains seven **fictional** demo records. Changes persist in `careerpipeline.sqlite`. To start with an empty database:

```bash
DEMO_DATA=false DB_PATH=./my-applications.sqlite npm start
```

The HTTP server binds to localhost by default. This is a single-user educational app, not an authenticated multi-user service. Keep personal job-search information in your local database, not in Git.

During development, run `npm run server` and `npm run dev` in two terminals; open the Vite URL printed in the second terminal. The Vite proxy forwards API requests to port 8080.

## Architecture

```text
React dashboard (App.jsx, components.jsx)
    ↓ fetch (api.js)
Node.js HTTP server (server.mjs)
    ↓ input validation & workflow rules (domain.mjs)
SQLite data layer (store.mjs)
    ├── applications
    ├── history (foreign key with cascade delete)
    └── settings (seed marker)
```

Creation defaults to Saved. Applying sets the application date. The saved, applied, screening, interview, offer, rejected, and withdrawn stages allow forward transitions and withdrawal; closed rejection/withdrawal records cannot be reopened. Stage changes and history inserts are atomic. User-supplied query parameters are bound rather than interpolated into SQL.

## REST API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | /api/applications | Search and filter (q, stage, priority, followUp, asOf) |
| POST | /api/applications | Create a saved opportunity |
| GET | /api/applications/:id | Get details |
| PUT | /api/applications/:id | Replace editable application fields |
| PATCH | /api/applications/:id/stage | Move stage (stage, optional asOf) |
| GET | /api/applications/:id/history | Stage history |
| DELETE | /api/applications/:id | Delete record and history |
| GET | /api/summary | Aggregated KPIs and stage/source counts (asOf) |
| GET | /api/export.csv | Download filtered CSV |

Example:

```bash
curl -X POST http://127.0.0.1:8080/api/applications \
  -H 'Content-Type: application/json' \
  -d '{"company":"Example Studio","role":"Node.js Developer","priority":"high","followUp":"2027-01-05"}'
```

Dates use YYYY-MM-DD and the browser's local day is passed for follow-up calculations. Due follow-ups are today or earlier; upcoming follow-ups are tomorrow through seven days ahead. Offers, rejected and withdrawn records are excluded from both follow-up views.

## Verification

- `npm test`: 14 passing automated domain, database, persistence, CSV and HTTP API tests.
- `npm run build`: production build passed.
- `browser-check.py`: optional interactive smoke test; could not execute in the development environment because its Chromium binary was missing. To run it locally, install Python Playwright and Chromium (`pip install playwright && python -m playwright install chromium`), then start a separate empty demo database (`DEMO_DATA=false DB_PATH=:memory: npm start`) and run `python browser-check.py`.
- The build used locally available dependencies matching the lockfile; a fresh network installation was not verified.

See the test and build logs. This project tracks application records manually; it does not scrape job boards, send applications, or make claims about real employers. AI-assisted development; review the code and use the tests to learn the implementation.

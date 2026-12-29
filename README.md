# Student Management System

A complete full-stack student directory built with **React.js**, **Node.js**, **Express.js**, and **MySQL / MariaDB**. Includes full CRUD, live search, course and age filters, sorting, pagination, CSV export, stats dashboard, automated integration tests, Docker deployment, and a running live demo.

## Live Demo

**https://student-management-fullstack-one.vercel.app** (Vercel production deployment, connected to this GitHub repo — auto-deploys on push)

Local development: **http://localhost:5000** (built app + API) or **http://localhost:5174** (Vite dev server with `/api` proxy).

The backend transparently supports **MySQL/MariaDB** locally (via `DB_*` variables) and **PostgreSQL** in hosted environments (when `DATABASE_URL` is set), using the same SQL queries and API.

## Features

- **Create, read, update, delete** student records with duplicate-email protection and input validation
- **Live search** across name, email, and course (debounced, SQL-wildcard escaped)
- **Filter** by course and age range; **sort** by any column; **paginate** results
- **Dashboard stats** (total students, courses, average age) and **CSV export**
- **Responsive UI** with loading, empty, error, confirmation, and toast states
- **REST API** with consistent JSON responses, parameterized SQL queries, and structured errors
- **Automated tests** (18 integration tests) running against a real MySQL-compatible database

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 6, plain CSS |
| Backend | Node.js 18+, Express 4, mysql2/promise, helmet, cors |
| Database | MySQL 8.0 / MariaDB 10.6+ |
| Testing | Node's built-in test runner (`node:test`), Supertest |
| Deployment | Docker / Docker Compose, single-port production serving |

## Project Structure

```
├── client/                 React + Vite frontend
│   ├── src/App.jsx         Main UI, state, filters, pagination
│   ├── src/api.js          Fetch client
│   └── src/components/     StudentModal.jsx, ConfirmDialog.jsx
├── server/                 Express API
│   ├── db/schema.sql       Database and table definition
│   ├── db/seed.sql         Sample students
│   ├── src/config/db.js    Connection pool + SQL runner
│   ├── src/controllers/    Business logic & queries
│   ├── src/middleware/     Validation & error handling
│   ├── src/routes/         API routes
│   └── tests/              Integration tests
├── Dockerfile              Multi-stage production image
├── docker-compose.yml      App + MySQL 8.0 stack
└── package.json            npm workspaces root scripts
```

## Getting Started

### Prerequisites

- Node.js 18+
- MySQL 8.0+ or MariaDB 10.6+ running locally (or use Docker Compose below)

### 1. Configure environment

```bash
cp .env.example .env
# Edit DB_USER, DB_PASSWORD, DB_NAME, and DB_ADMIN_PASSWORD for your database
```

An app user with CRUD privileges is sufficient at runtime; the admin credentials are only used by `npm run db:setup` to create the database/table if missing.

### 2. Install, initialize, and run

```bash
npm install
npm run db:setup     # creates database + students table (idempotent)
npm run db:seed      # optional: inserts 12 sample students
npm run dev          # API on :5000, Vite dev app on :5174
```

Or run the production build on a single port:

```bash
npm run build
npm start            # serves React build + API at http://localhost:5000
```

### 3. Run tests

```bash
npm test             # 18 integration tests against the configured database
```

Tests create temporary records with unique emails and remove them afterwards, leaving existing data untouched.

## API Reference

All responses use `{ "success": true, "data": ... }` or `{ "success": false, "error": "...", "details": {...} }`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Database connectivity and student count |
| `GET` | `/api/meta` | Stats (total, avg age, courses) and course options |
| `GET` | `/api/students` | List with `search`, `course`, `minAge`, `maxAge`, `sortBy`, `sortOrder`, `page`, `limit` |
| `GET` | `/api/students/:id` | Get a single student |
| `POST` | `/api/students` | Create a student (`name`, `email`, optional `age`, `course`) |
| `PUT` / `PATCH` | `/api/students/:id` | Update a student (full or partial) |
| `DELETE` | `/api/students/:id` | Delete a student |

Example:

```bash
curl "http://localhost:5000/api/students?search=aarav&sortBy=age&sortOrder=DESC&page=1&limit=5"
curl -X POST http://localhost:5000/api/students \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@university.edu","age":21,"course":"Computer Science"}'
```

## Deployment

### Docker Compose (recommended, includes MySQL)

```bash
docker compose up --build -d
# App: http://localhost:5000
```

The MySQL container is initialized with `server/db/schema.sql` and `server/db/seed.sql` on first start and data persists in a named volume.

### Vercel (already deployed)

`vercel.json` builds the React app into `client/dist` (served as static files) and rewrites non-static requests to the Express serverless function in `api/index.js`. Set `DATABASE_URL` (e.g. Neon PostgreSQL) in the Vercel project; `api/index.js` runs the idempotent schema check on cold start. The GitHub repo is connected for automatic deployments on push.

### Other cloud hosting (Render, Railway, Fly.io, AWS, etc.)

1. Provision a managed MySQL database and set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (or set `DATABASE_URL` for PostgreSQL).
2. Set `NODE_ENV=production` and `PORT` (default `5000`).
3. Build with `npm install && npm run build`, start with `npm start`.
4. Express serves both the API and the built React app on the same port.

## Database Schema

`students(id, name, email UNIQUE, age, course, created_at, updated_at)` with a `CHECK` constraint keeping `age` between 1 and 120 (or NULL). All queries use prepared statements/parameterized inputs.

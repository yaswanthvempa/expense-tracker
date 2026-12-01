# LedgerLeaf — Personal Finance & Expense Tracker

A full-stack Personal Finance and Expense Tracker built with **React (Vite)**, **Node.js**, **Express.js**, and **PostgreSQL**. Designed with a calm, editorial financial UI (`#F8F7F3` warm canvas, `#52745A` sage accent) and strict user-level data isolation.

## Key Features

- **Authentication & Security:** JWT authentication, bcrypt password hashing, protected routes, auth rate limiting, parameterized SQL queries, and `express-validator` input validation.
- **Financial Dashboard:** Available balance, total income, total expenses, monthly spending, Recharts 6-month Income vs. Expense bar chart, category spending donut chart, budget progress bars, and recent transactions.
- **Income & Expense Management:** Create, edit, and delete transactions with type-filtered categories and exact `NUMERIC(12, 2)` calculations.
- **Categories:** 13 pre-seeded defaults (8 expense, 5 income) plus custom category CRUD. Deleting a category preserves historical transactions as `Uncategorized`.
- **Monthly Budgets:** Per-category monthly spending caps with automatic utilization percentages and approaching (`>=80%`) / over-limit warnings.
- **Reports, Filters & CSV Export:** Search, filter by type/category/date range, sort, paginate, inspect 6/12-month cashflow tables, and export filtered transactions to CSV.
- **User Profile:** Update full name, email, preferred currency (`INR`, `USD`, `EUR`, `GBP`), monthly income goal, and change password.

## Tech Stack

- **Frontend:** React 18, Vite 6, React Router DOM 7, Axios, Recharts 2, CSS3
- **Backend:** Node.js, Express.js, `pg`, `bcrypt`, `jsonwebtoken`, `express-validator`, `express-rate-limit`, `morgan`, `cors`, `dotenv`
- **Database:** PostgreSQL (`expense_tracker` schema)

## Local Setup

### 1. Database Setup (PostgreSQL)
Ensure PostgreSQL is running locally, then execute the schema and seed scripts against your `postgres` database:
```powershell
psql -h localhost -p 5432 -U postgres -d postgres -f database/schema.sql
psql -h localhost -p 5432 -U postgres -d postgres -f database/seed.sql
```

### 2. Backend Setup
```powershell
cd backend
copy .env.example .env
# Edit backend/.env with your local PostgreSQL password and JWT_SECRET
npm.cmd install
npm.cmd run dev
```
Backend runs at `http://localhost:5000`.

### 3. Frontend Setup
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
Frontend runs at `http://localhost:5173`.

### Demo Credentials (Seeded Locally)
- **Email:** `demo@ledgerleaf.local`
- **Password:** `Demo@1234`

## Running Automated Tests
```powershell
cd backend
npm.cmd test
```

## Pre-Deployment Security & Cloud Deployment (Free & Always Online: Vercel + Neon)

To host this project for free with no 30-day database expiry and fast cold starts:

### 1. Create a Free Persistent Database on Neon
1. Create a free project on [Neon](https://neon.tech) and copy the `DATABASE_URL` connection string.
2. Initialize the `expense_tracker` schema (and optional demo data) in your cloud database from `backend/`:
   ```powershell
   $env:DATABASE_URL="your_neon_connection_string"
   npm.cmd run db:seed
   ```

### 2. Deploy Backend & Frontend on Vercel (or Render via `render.yaml`)
- **Backend Vercel Project (`Root Directory: backend`):**
  - Add env vars: `DATABASE_URL`, `DB_SSL=true`, `DB_SCHEMA=expense_tracker`, `JWT_SECRET` (32+ random chars), `CLIENT_URL` (your Vercel frontend URL, e.g. `https://ledgerleaf.vercel.app`), `NODE_ENV=production`.
- **Frontend Vercel Project (`Root Directory: frontend`):**
  - Framework preset: `Vite`, Build command: `npm run build`, Output directory: `dist`.
  - Add env var: `VITE_API_URL=https://your-backend-vercel-url.vercel.app/api`.

### Pre-Deployment Security Checklist
Before deploying to production:
1. Never reuse your local development PostgreSQL password in production.
2. Generate a cryptographically random `JWT_SECRET` (32+ bytes).
3. Set `CLIENT_URL` strictly to your deployed frontend HTTPS origin.
4. Ensure `DB_SSL=true` when connecting to a managed cloud database.
5. Verify `.env` is ignored by Git and never committed.

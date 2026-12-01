# Testing Checklist

All backend test cases (`TC-01` through `TC-14`) were executed via `npm.cmd test` (`node --test tests/*.test.js`) against the local PostgreSQL `expense_tracker` schema, followed by live server verification and frontend production build (`vite build`).

## Automated Backend API Test Results

| Test Case ID | Feature | Input | Expected Output | Actual Output | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-01 | Health Check | `GET /api/health` | `200 OK`, `success: true` | `200 OK` (22.3ms) | Pass |
| TC-02 | Registration Validation | Empty body, bad email + mismatched confirm password, short password | `400 Bad Request` with clear message | `400 Bad Request` for all 3 cases (32.2ms) | Pass |
| TC-03 | User Registration & Seeding | Valid User A payload (`INR`) | `201 Created`, JWT issued, no `password_hash`, 13 default categories seeded | `201 Created`, 13 categories verified (100.7ms) | Pass |
| TC-04 | Duplicate Email Prevention | `POST /api/auth/register` with existing email | `409 Conflict` | `409 Conflict` (3.9ms) | Pass |
| TC-05 | User Login | Wrong password, then valid password | `401` on wrong, `200` + token on valid | `401` then `200` (131.1ms) | Pass |
| TC-06 | Auth Middleware | `GET /api/auth/me` with no token, bad token, valid token | `401`, `401`, `200` with user ID | `401`, `401`, `200` (11.3ms) | Pass |
| TC-07 | Transaction Validation | Negative amount, invalid date, income tx with expense category, >255 char description | `400 Bad Request` for each | `400 Bad Request` for all 4 checks (18.4ms) | Pass |
| TC-08 | Transaction CRUD & Math | Income `50000.55`, Expense `12000.25` updated to `12500.25`, search filter, dashboard summary | `available_balance = 37500.30` | `total_income: 50000.55`, `total_expenses: 12500.25`, `available_balance: 37500.3` (47.1ms) | Pass |
| TC-09 | User Data Isolation | User B tries `GET` and `DELETE` on User A's transaction | `404 Not Found` (blocked) | `404` on both `GET` and `DELETE` (81.8ms) | Pass |
| TC-10 | Category CRUD & History | Create `Coffee Shops`, link tx (`350`), rename to `Cafes`, delete category | `200`, tx preserved with `category_id: null`, `Uncategorized` | Tx preserved with `category_id: null`, `Uncategorized` (39.4ms) | Pass |
| TC-11 | Budget CRUD & Limits | Negative limit (`400`), limit `10000` when spent `12500.25` (`exceeded`), duplicate (`409`), update to `20000` (`ok`), delete | Proper status codes, `remaining: 7499.75` | All assertions passed (28.9ms) | Pass |
| TC-12 | Dashboard Analytics | `GET /api/dashboard/monthly?months=6` and `/categories?type=expense&scope=all` | 6 month rows, category total `12850.25` | 6 rows returned, `total: 12850.25` (10.0ms) | Pass |
| TC-13 | Profile & Password Change | Update currency to `USD`, change password, login with new password | `200 OK` on update, change, and new login | All 3 succeeded (257.2ms) | Pass |
| TC-14 | Transaction Delete & Bad ID | `GET /transactions/not-an-id`, `DELETE` tx, `GET` deleted tx | `400`, `200`, `404` | `400`, `200`, `404` (9.7ms) | Pass |

## Live Server, Database & Build Verification

| Check ID | Area | Command / Action | Expected Output | Actual Output | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| V-01 | PostgreSQL Schema & Seed | `psql -f schema.sql` and `psql -f seed.sql` | 4 tables, 1 user, 13 categories, 17 tx, 4 budgets | All created cleanly, `income=210400.00`, `expense=77199.00` | Pass |
| V-02 | Live HTTP Server + Demo Login | Started `node src/server.js`, called `/api/health`, `/api/auth/login` (`demo@ledgerleaf.local`), `/api/dashboard/summary` | `200 OK`, `available_balance = 133201`, `4` budgets | `Demo Login User: Aarav Sharma`, `Available Balance: 133201`, `Budgets Count: 4` | Pass |
| V-03 | Frontend Production Build | `npm.cmd run build` (`vite build`) in `frontend/` | Clean bundle with 0 errors | `✓ built in 3.92s` (`dist/index.html`, CSS, JS) | Pass |

# API Documentation

Base URL (local development): `http://localhost:5000/api`

All private endpoints require the header:
```http
Authorization: Bearer <jwt_token>
```

Error responses follow a consistent JSON structure:
```json
{
  "success": false,
  "message": "Human-readable error description"
}
```

---

## 1. Health Check
- **`GET /api/health`**
  - **Auth:** Public
  - **200 OK:** `{ "success": true, "message": "Personal Finance API is running.", "environment": "development" }`

---

## 2. Authentication (`/api/auth`)
Rate-limited to prevent brute-force attempts on `/register` and `/login`.

### `POST /api/auth/register`
Creates a new user account and automatically seeds 13 default categories (8 expense, 5 income) in a single PostgreSQL transaction.
- **Body:** `{ "full_name": "Priya Nair", "email": "priya@example.com", "password": "Password123", "confirm_password": "Password123", "currency": "INR" }`
- **Responses:** `201 Created` (`{ token, user }`), `400 Bad Request` (validation failure), `409 Conflict` (duplicate email).

### `POST /api/auth/login`
Verifies email & bcrypt password hash and issues a JWT.
- **Body:** `{ "email": "demo@ledgerleaf.local", "password": "Demo@1234" }`
- **Responses:** `200 OK` (`{ token, user }`), `401 Unauthorized` (invalid credentials).

### `GET /api/auth/me`
- **Auth:** Bearer JWT
- **Responses:** `200 OK` (`{ user }`), `401 Unauthorized`.

---

## 3. User Profile (`/api/users`)
- **`GET /api/users/profile`** — Returns authenticated user profile (never includes `password_hash`).
- **`PUT /api/users/profile`** — Updates `full_name`, `email`, `currency` (`INR | USD | EUR | GBP`), and `monthly_income_goal`.
- **`PUT /api/users/change-password`** — Body: `{ current_password, new_password, confirm_new_password }`. Verifies current password before hashing and saving new password.

---

## 4. Categories (`/api/categories`)
- **`GET /api/categories?type=expense|income`** — Lists user's categories with `transaction_count`.
- **`POST /api/categories`** — Body: `{ "name": "Subscriptions", "type": "expense" }`. Returns `201` or `409` if duplicate.
- **`PUT /api/categories/:id`** — Renames/updates category (prevents switching type if transactions already reference it).
- **`DELETE /api/categories/:id`** — Deletes category. Existing transactions are preserved with `category_id = NULL` (`Uncategorized`).

---

## 5. Transactions (`/api/transactions`)
- **`GET /api/transactions`**
  - **Query Params:** `search`, `type` (`income|expense`), `category_id`, `start_date` (`YYYY-MM-DD`), `end_date` (`YYYY-MM-DD`), `sort_by` (`transaction_date|amount|created_at`), `sort_order` (`asc|desc`), `page`, `limit`, `export_all` (`true|false`).
  - **200 OK:** `{ transactions, pagination: { page, limit, total, totalPages }, totals: { income, expense, net } }`
- **`GET /api/transactions/:id`** — Returns a single transaction owned by the current user (`404` otherwise).
- **`POST /api/transactions`** — Body: `{ type, amount, category_id, transaction_date, description }`. Validates `amount > 0` and verifies `category_id` belongs to user and matches `type`.
- **`PUT /api/transactions/:id`** — Updates transaction owned by the user.
- **`DELETE /api/transactions/:id`** — Deletes transaction owned by the user.

---

## 6. Budgets (`/api/budgets`)
- **`GET /api/budgets?month=12&year=2026`** — Lists monthly expense budgets with calculated `spent`, `remaining`, `percentage`, and `status` (`ok | warning | exceeded`).
- **`POST /api/budgets`** — Body: `{ category_id, amount_limit, month, year }`. Returns `409` if budget already exists for that category/month/year.
- **`PUT /api/budgets/:id`** — Body: `{ amount_limit }`. Updates monthly limit.
- **`DELETE /api/budgets/:id`** — Deletes monthly budget.

---

## 7. Dashboard & Analytics (`/api/dashboard`)
- **`GET /api/dashboard/summary?month=12&year=2026`** — Returns `total_income`, `total_expenses`, `available_balance`, `monthly_income`, `monthly_spending`, `monthly_net`, `recent_transactions`, `budgets`, and `budget_overview`.
- **`GET /api/dashboard/monthly?months=6`** — Returns monthly income, expense, and net totals for the last 1–12 months using PostgreSQL `generate_series`.
- **`GET /api/dashboard/categories?month=12&year=2026&type=expense&scope=month|all`** — Returns category-wise totals and percentage shares.

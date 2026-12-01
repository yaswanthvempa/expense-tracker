# Project Architecture & Junior Developer Guide

This document explains how **LedgerLeaf** works end-to-end so you can confidently maintain it and explain every part in technical interviews.

---

## 1. High-Level Request Flow

1. **React Frontend (`frontend/`)** renders pages using React Router and calls helper functions in `frontend/src/services/`.
2. **Axios (`frontend/src/services/api.js`)** attaches `Authorization: Bearer <token>` from `localStorage` and sends HTTP requests to `/api/...` (proxied by Vite to `http://localhost:5000`).
3. **Express Router (`backend/src/routes/`)** matches the URL and runs middleware in order:
   - `authRateLimiter` (on `/login` and `/register`)
   - `authenticate` (`authMiddleware.js`) — verifies JWT and loads `req.user`
   - Validation rules (`validators/*.js`) + `validateRequest` (`validateMiddleware.js`)
4. **Controller (`backend/src/controllers/`)** extracts validated fields from `req.body` / `req.query` / `req.params`, calls a service, and sends a structured HTTP response (`200`, `201`, etc.).
5. **Service (`backend/src/services/`)** enforces business rules (like verifying category ownership) and runs **parameterized SQL queries** (`$1, $2`) via `backend/src/config/db.js`.
6. **Centralized Error Middleware (`errorMiddleware.js`)** catches thrown `AppError`s and PostgreSQL error codes (`23505` duplicate -> `409`, `22P02` bad ID -> `400`) and returns clean JSON.

---

## 2. Important SQL Queries Explained

### A. Monthly Budget Utilization (`budgetService.js`)
```sql
SELECT
  b.id,
  c.name AS category_name,
  b.amount_limit,
  COALESCE(SUM(t.amount), 0)::NUMERIC(12, 2) AS spent
FROM expense_tracker.budgets b
INNER JOIN expense_tracker.categories c ON c.id = b.category_id
LEFT JOIN expense_tracker.transactions t
  ON t.user_id = b.user_id
  AND t.category_id = b.category_id
  AND t.type = 'expense'
  AND EXTRACT(MONTH FROM t.transaction_date) = b.month
  AND EXTRACT(YEAR FROM t.transaction_date) = b.year
WHERE b.user_id = $1 AND b.month = $2 AND b.year = $3
GROUP BY b.id, c.name;
```
- **Why `LEFT JOIN`?** Even if you spent `0` in a budgeted category this month, the budget row still appears (`COALESCE(SUM(...), 0)` turns `NULL` into `0.00`).
- **Why `NUMERIC(12, 2)`?** Financial totals stay exact to the cent/paisa without floating-point drift.

### B. 6-Month Cashflow Chart (`dashboardService.js`)
```sql
WITH month_series AS (
  SELECT DATE_TRUNC('month', CURRENT_DATE) - (n || ' months')::INTERVAL AS month_start
  FROM generate_series(0, $2 - 1) AS n
)
SELECT
  TO_CHAR(ms.month_start, 'Mon YY') AS label,
  COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0)::NUMERIC(12, 2) AS income,
  COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0)::NUMERIC(12, 2) AS expense
FROM month_series ms
LEFT JOIN expense_tracker.transactions t
  ON t.user_id = $1
  AND DATE_TRUNC('month', t.transaction_date) = ms.month_start
GROUP BY ms.month_start
ORDER BY ms.month_start ASC;
```
- **Why `generate_series`?** If a user had no transactions in a past month, a plain `GROUP BY` would skip that month and break the chart timeline. `generate_series` guarantees every month appears with `0` values when empty.

### C. Preserving Transaction History (`schema.sql`)
- `transactions.category_id` uses `REFERENCES expense_tracker.categories(id) ON DELETE SET NULL`.
- Deleting a category sets `category_id` to `NULL` on historical transactions, and `SELECT` queries display `COALESCE(c.name, 'Uncategorized')`.

---

## 3. Common Errors & How to Debug Them

| Error | Likely Cause | Fix |
| :--- | :--- | :--- |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL service stopped | Start `postgresql-x64-19` service in Windows Services |
| `401 Unauthorized` on API calls | Missing/expired JWT or wrong `JWT_SECRET` | Sign in again so `localStorage` receives a fresh token |
| `400 Bad Request` on transaction create | Category type mismatch (e.g. `expense` tx with `Salary` category) | Pick a category matching the selected transaction type |
| `npm.ps1 cannot be loaded` in Windows PowerShell | PowerShell execution policy blocks `.ps1` scripts | Use `npm.cmd` instead of `npm` |

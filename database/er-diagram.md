# Database Entity-Relationship Diagram & Design

All tables live inside the isolated `expense_tracker` schema within PostgreSQL.

## ER Diagram

```mermaid
erDiagram
    USERS ||--o{ CATEGORIES : "owns"
    USERS ||--o{ TRANSACTIONS : "records"
    USERS ||--o{ BUDGETS : "sets"
    CATEGORIES ||--o{ TRANSACTIONS : "classifies (SET NULL on delete)"
    CATEGORIES ||--o{ BUDGETS : "limits (CASCADE on delete)"

    USERS {
        serial id PK
        varchar full_name
        varchar email UK
        text password_hash
        varchar currency
        numeric monthly_income_goal
        timestamptz created_at
        timestamptz updated_at
    }

    CATEGORIES {
        serial id PK
        integer user_id FK
        varchar name
        varchar type
        boolean is_default
        timestamptz created_at
        timestamptz updated_at
    }

    TRANSACTIONS {
        serial id PK
        integer user_id FK
        integer category_id FK
        varchar type
        numeric amount
        varchar description
        date transaction_date
        timestamptz created_at
        timestamptz updated_at
    }

    BUDGETS {
        serial id PK
        integer user_id FK
        integer category_id FK
        numeric amount_limit
        smallint month
        smallint year
        timestamptz created_at
        timestamptz updated_at
    }
```

## Key Design Decisions

1. **Schema Isolation (`expense_tracker`)**: Keeps all tables, indexes, and trigger functions separated from `public` or other projects on the same PostgreSQL instance.
2. **Exact Financial Math (`NUMERIC(12, 2)`)**: Avoids IEEE-754 floating-point rounding inaccuracies (`FLOAT` / `DOUBLE PRECISION`) when summing totals or computing balances.
3. **Preserving History (`ON DELETE SET NULL`)**: When a user deletes a category, `transactions.category_id` becomes `NULL` rather than deleting historical transactions.
4. **Unique Constraints & Checks**:
   - `users.email` is unique to prevent duplicate registrations.
   - `categories(user_id, name, type)` prevents duplicate category names within the same type per user.
   - `budgets(user_id, category_id, month, year)` prevents duplicate monthly budgets for the same category.
   - `CHECK` constraints enforce `amount > 0`, `amount_limit > 0`, `month BETWEEN 1 AND 12`, and `type IN ('income', 'expense')` at the database level.
5. **Automatic `updated_at` Timestamps**: Trigger `trg_*_updated_at` refreshes `updated_at` on every `UPDATE`.

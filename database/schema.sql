-- ============================================================================
-- Personal Finance & Expense Tracker - PostgreSQL Schema
-- Schema: expense_tracker (isolated inside the postgres database)
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS expense_tracker;

-- Helper trigger function to automatically refresh updated_at on row updates
CREATE OR REPLACE FUNCTION expense_tracker.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 1. USERS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expense_tracker.users (
    id                  SERIAL PRIMARY KEY,
    full_name           VARCHAR(100) NOT NULL CHECK (char_length(trim(full_name)) >= 2),
    email               VARCHAR(255) NOT NULL UNIQUE,
    password_hash       TEXT NOT NULL,
    currency            VARCHAR(10) NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD', 'EUR', 'GBP')),
    monthly_income_goal NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (monthly_income_goal >= 0),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_users_updated_at ON expense_tracker.users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON expense_tracker.users
    FOR EACH ROW
    EXECUTE FUNCTION expense_tracker.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. CATEGORIES TABLE
-- Each user owns their own set of income & expense categories.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expense_tracker.categories (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES expense_tracker.users(id) ON DELETE CASCADE,
    name        VARCHAR(50) NOT NULL CHECK (char_length(trim(name)) >= 1),
    type        VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
    is_default  BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_categories_user_name_type UNIQUE (user_id, name, type)
);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON expense_tracker.categories;
CREATE TRIGGER trg_categories_updated_at
    BEFORE UPDATE ON expense_tracker.categories
    FOR EACH ROW
    EXECUTE FUNCTION expense_tracker.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. TRANSACTIONS TABLE
-- ON DELETE SET NULL on category_id preserves financial history if a category is deleted.
-- Monetary amounts use NUMERIC(12, 2) to prevent floating-point rounding errors.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expense_tracker.transactions (
    id               SERIAL PRIMARY KEY,
    user_id          INTEGER NOT NULL REFERENCES expense_tracker.users(id) ON DELETE CASCADE,
    category_id      INTEGER REFERENCES expense_tracker.categories(id) ON DELETE SET NULL,
    type             VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
    amount           NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    description      VARCHAR(255) NOT NULL DEFAULT '',
    transaction_date DATE NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON expense_tracker.transactions;
CREATE TRIGGER trg_transactions_updated_at
    BEFORE UPDATE ON expense_tracker.transactions
    FOR EACH ROW
    EXECUTE FUNCTION expense_tracker.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. BUDGETS TABLE
-- Monthly spending limits per expense category per user.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expense_tracker.budgets (
    id           SERIAL PRIMARY KEY,
    user_id      INTEGER NOT NULL REFERENCES expense_tracker.users(id) ON DELETE CASCADE,
    category_id  INTEGER NOT NULL REFERENCES expense_tracker.categories(id) ON DELETE CASCADE,
    amount_limit NUMERIC(12, 2) NOT NULL CHECK (amount_limit > 0),
    month        SMALLINT NOT NULL CHECK (month BETWEEN 1 AND 12),
    year         SMALLINT NOT NULL CHECK (year BETWEEN 2000 AND 2100),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_budgets_user_cat_period UNIQUE (user_id, category_id, month, year)
);

DROP TRIGGER IF EXISTS trg_budgets_updated_at ON expense_tracker.budgets;
CREATE TRIGGER trg_budgets_updated_at
    BEFORE UPDATE ON expense_tracker.budgets
    FOR EACH ROW
    EXECUTE FUNCTION expense_tracker.set_updated_at();

-- ----------------------------------------------------------------------------
-- INDEXES FOR QUERY PERFORMANCE
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_categories_user_type
    ON expense_tracker.categories (user_id, type);

CREATE INDEX IF NOT EXISTS idx_transactions_user_date
    ON expense_tracker.transactions (user_id, transaction_date DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_user_type_date
    ON expense_tracker.transactions (user_id, type, transaction_date DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_category
    ON expense_tracker.transactions (category_id);

CREATE INDEX IF NOT EXISTS idx_budgets_user_period
    ON expense_tracker.budgets (user_id, year, month);

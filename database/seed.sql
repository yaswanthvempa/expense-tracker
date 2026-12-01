-- ============================================================================
-- Personal Finance & Expense Tracker - Sample Seed Data
-- Demo login: demo@ledgerleaf.local / Demo@1234
-- Safe to re-run (idempotent).
-- ============================================================================

DO $$
DECLARE
    v_user_id INTEGER;
    v_tx_count INTEGER;
    v_curr_month SMALLINT := EXTRACT(MONTH FROM CURRENT_DATE)::SMALLINT;
    v_curr_year  SMALLINT := EXTRACT(YEAR FROM CURRENT_DATE)::SMALLINT;

    cat_salary        INTEGER;
    cat_freelance     INTEGER;
    cat_investments   INTEGER;
    cat_food          INTEGER;
    cat_transport     INTEGER;
    cat_shopping      INTEGER;
    cat_entertainment INTEGER;
    cat_healthcare    INTEGER;
    cat_education     INTEGER;
    cat_bills         INTEGER;
BEGIN
    -- 1. Insert demo user if not already present
    INSERT INTO expense_tracker.users (full_name, email, password_hash, currency, monthly_income_goal)
    VALUES (
        'Aarav Sharma',
        'demo@ledgerleaf.local',
        '$2b$10$LVeLNzOp6fxzj13Z.uHWyuEXB08wVzpbXYMWUFhKaHKcbp2qMdIiG',
        'INR',
        75000.00
    )
    ON CONFLICT (email) DO NOTHING;

    SELECT id INTO v_user_id
    FROM expense_tracker.users
    WHERE email = 'demo@ledgerleaf.local';

    -- 2. Insert default expense & income categories for demo user
    INSERT INTO expense_tracker.categories (user_id, name, type, is_default)
    VALUES
        (v_user_id, 'Food', 'expense', TRUE),
        (v_user_id, 'Transportation', 'expense', TRUE),
        (v_user_id, 'Shopping', 'expense', TRUE),
        (v_user_id, 'Entertainment', 'expense', TRUE),
        (v_user_id, 'Healthcare', 'expense', TRUE),
        (v_user_id, 'Education', 'expense', TRUE),
        (v_user_id, 'Bills', 'expense', TRUE),
        (v_user_id, 'Other', 'expense', TRUE),
        (v_user_id, 'Salary', 'income', TRUE),
        (v_user_id, 'Freelance', 'income', TRUE),
        (v_user_id, 'Business', 'income', TRUE),
        (v_user_id, 'Investments', 'income', TRUE),
        (v_user_id, 'Other', 'income', TRUE)
    ON CONFLICT (user_id, name, type) DO NOTHING;

    -- Fetch category IDs
    SELECT id INTO cat_salary        FROM expense_tracker.categories WHERE user_id = v_user_id AND name = 'Salary' AND type = 'income';
    SELECT id INTO cat_freelance     FROM expense_tracker.categories WHERE user_id = v_user_id AND name = 'Freelance' AND type = 'income';
    SELECT id INTO cat_investments   FROM expense_tracker.categories WHERE user_id = v_user_id AND name = 'Investments' AND type = 'income';
    SELECT id INTO cat_food          FROM expense_tracker.categories WHERE user_id = v_user_id AND name = 'Food' AND type = 'expense';
    SELECT id INTO cat_transport     FROM expense_tracker.categories WHERE user_id = v_user_id AND name = 'Transportation' AND type = 'expense';
    SELECT id INTO cat_shopping      FROM expense_tracker.categories WHERE user_id = v_user_id AND name = 'Shopping' AND type = 'expense';
    SELECT id INTO cat_entertainment FROM expense_tracker.categories WHERE user_id = v_user_id AND name = 'Entertainment' AND type = 'expense';
    SELECT id INTO cat_healthcare    FROM expense_tracker.categories WHERE user_id = v_user_id AND name = 'Healthcare' AND type = 'expense';
    SELECT id INTO cat_education     FROM expense_tracker.categories WHERE user_id = v_user_id AND name = 'Education' AND type = 'expense';
    SELECT id INTO cat_bills         FROM expense_tracker.categories WHERE user_id = v_user_id AND name = 'Bills' AND type = 'expense';

    -- 3. Insert sample transactions only if demo user currently has none
    SELECT COUNT(*) INTO v_tx_count
    FROM expense_tracker.transactions
    WHERE user_id = v_user_id;

    IF v_tx_count = 0 THEN
        INSERT INTO expense_tracker.transactions (user_id, category_id, type, amount, description, transaction_date)
        VALUES
            -- Current month
            (v_user_id, cat_salary,        'income',  65000.00, 'Monthly software developer salary', DATE_TRUNC('month', CURRENT_DATE)::DATE),
            (v_user_id, cat_freelance,     'income',  12000.00, 'Landing page UI consultation',      CURRENT_DATE),
            (v_user_id, cat_bills,         'expense', 14500.00, 'Apartment rent and electricity',    DATE_TRUNC('month', CURRENT_DATE)::DATE),
            (v_user_id, cat_food,          'expense',  6800.00, 'Weekly groceries and fresh produce', DATE_TRUNC('month', CURRENT_DATE)::DATE),
            (v_user_id, cat_transport,     'expense',  2200.00, 'Metro pass and fuel',               DATE_TRUNC('month', CURRENT_DATE)::DATE),
            (v_user_id, cat_education,     'expense',  1999.00, 'PostgreSQL system design course',   DATE_TRUNC('month', CURRENT_DATE)::DATE),
            (v_user_id, cat_entertainment, 'expense',   850.00, 'Weekend movie and coffee',          DATE_TRUNC('month', CURRENT_DATE)::DATE),

            -- 1 month ago
            (v_user_id, cat_salary,        'income',  65000.00, 'Monthly salary',                    (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month')::DATE + 1),
            (v_user_id, cat_investments,   'income',   3400.00, 'Mutual fund dividend payout',       (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month')::DATE + 12),
            (v_user_id, cat_bills,         'expense', 14200.00, 'Rent, internet, and water bill',    (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month')::DATE + 3),
            (v_user_id, cat_food,          'expense',  7400.00, 'Groceries and dining out',          (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month')::DATE + 9),
            (v_user_id, cat_shopping,      'expense',  4600.00, 'Work desk lamp and keyboard',       (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month')::DATE + 16),
            (v_user_id, cat_healthcare,    'expense',  1800.00, 'Annual dental checkup',             (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month')::DATE + 20),

            -- 2 months ago
            (v_user_id, cat_salary,        'income',  65000.00, 'Monthly salary',                    (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '2 months')::DATE + 1),
            (v_user_id, cat_bills,         'expense', 13900.00, 'Rent and broadband',                (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '2 months')::DATE + 4),
            (v_user_id, cat_food,          'expense',  6200.00, 'Monthly groceries',                 (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '2 months')::DATE + 10),
            (v_user_id, cat_transport,     'expense',  2750.00, 'Train tickets and cab rides',       (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '2 months')::DATE + 14);
    END IF;

    -- 4. Insert sample monthly budgets for the current month
    INSERT INTO expense_tracker.budgets (user_id, category_id, amount_limit, month, year)
    VALUES
        (v_user_id, cat_food,          8000.00, v_curr_month, v_curr_year),
        (v_user_id, cat_bills,        15000.00, v_curr_month, v_curr_year),
        (v_user_id, cat_transport,     4000.00, v_curr_month, v_curr_year),
        (v_user_id, cat_entertainment, 2500.00, v_curr_month, v_curr_year)
    ON CONFLICT (user_id, category_id, month, year) DO NOTHING;
END $$;

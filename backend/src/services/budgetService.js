const db = require('../config/db');
const AppError = require('../utils/AppError');

function enrichBudgetRow(row) {
  const limit = Number(row.amount_limit);
  const spent = Number(row.spent);
  const remaining = Number((limit - spent).toFixed(2));
  const percentage = limit > 0 ? Number(((spent / limit) * 100).toFixed(1)) : 0;

  let status = 'ok';
  if (spent > limit) {
    status = 'exceeded';
  } else if (percentage >= 80) {
    status = 'warning';
  }

  return {
    id: row.id,
    user_id: row.user_id,
    category_id: row.category_id,
    category_name: row.category_name,
    amount_limit: limit,
    spent,
    remaining,
    percentage,
    status,
    month: Number(row.month),
    year: Number(row.year),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function listBudgets(userId, { month, year }) {
  const now = new Date();
  const targetMonth = month ? Number(month) : now.getMonth() + 1;
  const targetYear = year ? Number(year) : now.getFullYear();

  const result = await db.query(
    `SELECT
       b.id,
       b.user_id,
       b.category_id,
       c.name AS category_name,
       b.amount_limit,
       b.month,
       b.year,
       b.created_at,
       b.updated_at,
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
     GROUP BY b.id, c.name
     ORDER BY c.name ASC`,
    [userId, targetMonth, targetYear]
  );

  return result.rows.map(enrichBudgetRow);
}

async function getBudgetById(userId, budgetId) {
  const result = await db.query(
    `SELECT
       b.id,
       b.user_id,
       b.category_id,
       c.name AS category_name,
       b.amount_limit,
       b.month,
       b.year,
       b.created_at,
       b.updated_at,
       COALESCE(SUM(t.amount), 0)::NUMERIC(12, 2) AS spent
     FROM expense_tracker.budgets b
     INNER JOIN expense_tracker.categories c ON c.id = b.category_id
     LEFT JOIN expense_tracker.transactions t
       ON t.user_id = b.user_id
       AND t.category_id = b.category_id
       AND t.type = 'expense'
       AND EXTRACT(MONTH FROM t.transaction_date) = b.month
       AND EXTRACT(YEAR FROM t.transaction_date) = b.year
     WHERE b.id = $1 AND b.user_id = $2
     GROUP BY b.id, c.name`,
    [budgetId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Budget not found.', 404);
  }

  return enrichBudgetRow(result.rows[0]);
}

async function createBudget(userId, { category_id, amount_limit, month, year }) {
  const catResult = await db.query(
    'SELECT id, name, type FROM expense_tracker.categories WHERE id = $1 AND user_id = $2',
    [Number(category_id), userId]
  );

  if (catResult.rows.length === 0) {
    throw new AppError('Selected category does not exist.', 400);
  }

  if (catResult.rows[0].type !== 'expense') {
    throw new AppError('Budgets can only be set for expense categories.', 400);
  }

  const existing = await db.query(
    `SELECT id FROM expense_tracker.budgets
     WHERE user_id = $1 AND category_id = $2 AND month = $3 AND year = $4`,
    [userId, Number(category_id), Number(month), Number(year)]
  );

  if (existing.rows.length > 0) {
    throw new AppError('A budget already exists for this category in the selected month.', 409);
  }

  const insertResult = await db.query(
    `INSERT INTO expense_tracker.budgets (user_id, category_id, amount_limit, month, year)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [userId, Number(category_id), Number(amount_limit).toFixed(2), Number(month), Number(year)]
  );

  return getBudgetById(userId, insertResult.rows[0].id);
}

async function updateBudget(userId, budgetId, { amount_limit }) {
  const result = await db.query(
    `UPDATE expense_tracker.budgets
     SET amount_limit = $1
     WHERE id = $2 AND user_id = $3
     RETURNING id`,
    [Number(amount_limit).toFixed(2), budgetId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Budget not found.', 404);
  }

  return getBudgetById(userId, budgetId);
}

async function deleteBudget(userId, budgetId) {
  const result = await db.query(
    `DELETE FROM expense_tracker.budgets
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [budgetId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Budget not found.', 404);
  }

  return result.rows[0];
}

module.exports = {
  listBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
};

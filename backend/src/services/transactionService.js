const db = require('../config/db');
const AppError = require('../utils/AppError');

const SORT_COLUMNS = {
  transaction_date: 't.transaction_date',
  amount: 't.amount',
  created_at: 't.created_at',
};

function formatTransactionRow(row) {
  return {
    ...row,
    amount: Number(row.amount),
    category_name: row.category_name || 'Uncategorized',
  };
}

async function listTransactions(userId, queryParams) {
  const {
    search = '',
    type = '',
    category_id = '',
    start_date = '',
    end_date = '',
    sort_by = 'transaction_date',
    sort_order = 'desc',
    page = 1,
    limit = 10,
    export_all = 'false',
  } = queryParams;

  const conditions = ['t.user_id = $1'];
  const values = [userId];
  let idx = 2;

  if (type) {
    conditions.push(`t.type = $${idx++}`);
    values.push(type);
  }

  if (category_id) {
    conditions.push(`t.category_id = $${idx++}`);
    values.push(Number(category_id));
  }

  if (start_date) {
    conditions.push(`t.transaction_date >= $${idx++}`);
    values.push(start_date);
  }

  if (end_date) {
    conditions.push(`t.transaction_date <= $${idx++}`);
    values.push(end_date);
  }

  if (search && search.trim() !== '') {
    conditions.push(`(t.description ILIKE $${idx} OR COALESCE(c.name, 'Uncategorized') ILIKE $${idx})`);
    values.push(`%${search.trim()}%`);
    idx += 1;
  }

  const whereClause = conditions.join(' AND ');
  const sortCol = SORT_COLUMNS[sort_by] || SORT_COLUMNS.transaction_date;
  const sortDir = String(sort_order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  const summaryResult = await db.query(
    `SELECT
       COUNT(*)::INTEGER AS total_count,
       COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0)::NUMERIC(12,2) AS filtered_income,
       COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0)::NUMERIC(12,2) AS filtered_expense
     FROM expense_tracker.transactions t
     LEFT JOIN expense_tracker.categories c ON c.id = t.category_id
     WHERE ${whereClause}`,
    values
  );

  const summary = summaryResult.rows[0];
  const total = summary.total_count;

  const isExport = export_all === 'true' || export_all === true;
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  let paginationSql = '';
  const dataValues = [...values];
  if (!isExport) {
    dataValues.push(safeLimit, offset);
    paginationSql = `LIMIT $${idx++} OFFSET $${idx++}`;
  }

  const rowsResult = await db.query(
    `SELECT
       t.id,
       t.user_id,
       t.category_id,
       c.name AS category_name,
       t.type,
       t.amount,
       t.description,
       TO_CHAR(t.transaction_date, 'YYYY-MM-DD') AS transaction_date,
       t.created_at,
       t.updated_at
     FROM expense_tracker.transactions t
     LEFT JOIN expense_tracker.categories c ON c.id = t.category_id
     WHERE ${whereClause}
     ORDER BY ${sortCol} ${sortDir}, t.id DESC
     ${paginationSql}`,
    dataValues
  );

  const income = Number(summary.filtered_income);
  const expense = Number(summary.filtered_expense);

  return {
    transactions: rowsResult.rows.map(formatTransactionRow),
    pagination: {
      page: isExport ? 1 : safePage,
      limit: isExport ? total || 1 : safeLimit,
      total,
      totalPages: isExport ? 1 : Math.max(1, Math.ceil(total / safeLimit)),
    },
    totals: {
      income,
      expense,
      net: Number((income - expense).toFixed(2)),
    },
  };
}

async function getTransactionById(userId, transactionId) {
  const result = await db.query(
    `SELECT
       t.id,
       t.user_id,
       t.category_id,
       c.name AS category_name,
       t.type,
       t.amount,
       t.description,
       TO_CHAR(t.transaction_date, 'YYYY-MM-DD') AS transaction_date,
       t.created_at,
       t.updated_at
     FROM expense_tracker.transactions t
     LEFT JOIN expense_tracker.categories c ON c.id = t.category_id
     WHERE t.id = $1 AND t.user_id = $2`,
    [transactionId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Transaction not found.', 404);
  }

  return formatTransactionRow(result.rows[0]);
}

async function verifyUserCategory(userId, categoryId, expectedType) {
  const catResult = await db.query(
    'SELECT id, name, type FROM expense_tracker.categories WHERE id = $1 AND user_id = $2',
    [categoryId, userId]
  );

  if (catResult.rows.length === 0) {
    throw new AppError('Selected category does not exist or does not belong to your account.', 400);
  }

  if (catResult.rows[0].type !== expectedType) {
    throw new AppError(
      `Selected category "${catResult.rows[0].name}" is a ${catResult.rows[0].type} category, not ${expectedType}.`,
      400
    );
  }

  return catResult.rows[0];
}

async function createTransaction(userId, { type, amount, category_id, description = '', transaction_date }) {
  await verifyUserCategory(userId, Number(category_id), type);

  const insertResult = await db.query(
    `INSERT INTO expense_tracker.transactions (user_id, category_id, type, amount, description, transaction_date)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [userId, Number(category_id), type, Number(amount).toFixed(2), description.trim(), transaction_date]
  );

  return getTransactionById(userId, insertResult.rows[0].id);
}

async function updateTransaction(userId, transactionId, { type, amount, category_id, description = '', transaction_date }) {
  const existing = await db.query(
    'SELECT id FROM expense_tracker.transactions WHERE id = $1 AND user_id = $2',
    [transactionId, userId]
  );

  if (existing.rows.length === 0) {
    throw new AppError('Transaction not found.', 404);
  }

  await verifyUserCategory(userId, Number(category_id), type);

  await db.query(
    `UPDATE expense_tracker.transactions
     SET type = $1,
         amount = $2,
         category_id = $3,
         description = $4,
         transaction_date = $5
     WHERE id = $6 AND user_id = $7`,
    [type, Number(amount).toFixed(2), Number(category_id), description.trim(), transaction_date, transactionId, userId]
  );

  return getTransactionById(userId, transactionId);
}

async function deleteTransaction(userId, transactionId) {
  const result = await db.query(
    `DELETE FROM expense_tracker.transactions
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [transactionId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Transaction not found.', 404);
  }

  return result.rows[0];
}

module.exports = {
  listTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};

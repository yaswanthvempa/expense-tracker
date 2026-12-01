const db = require('../config/db');
const AppError = require('../utils/AppError');

async function listCategories(userId, type = null) {
  const params = [userId];
  let typeClause = '';

  if (type) {
    params.push(type);
    typeClause = 'AND c.type = $2';
  }

  const result = await db.query(
    `SELECT
       c.id,
       c.name,
       c.type,
       c.is_default,
       c.created_at,
       c.updated_at,
       COUNT(t.id)::INTEGER AS transaction_count
     FROM expense_tracker.categories c
     LEFT JOIN expense_tracker.transactions t
       ON t.category_id = c.id AND t.user_id = c.user_id
     WHERE c.user_id = $1 ${typeClause}
     GROUP BY c.id
     ORDER BY c.type ASC, c.is_default DESC, c.name ASC`,
    params
  );

  return result.rows;
}

async function createCategory(userId, { name, type }) {
  const cleanName = name.trim();

  const duplicate = await db.query(
    `SELECT id FROM expense_tracker.categories
     WHERE user_id = $1 AND LOWER(name) = LOWER($2) AND type = $3`,
    [userId, cleanName, type]
  );

  if (duplicate.rows.length > 0) {
    throw new AppError(`A ${type} category named "${cleanName}" already exists.`, 409);
  }

  const result = await db.query(
    `INSERT INTO expense_tracker.categories (user_id, name, type, is_default)
     VALUES ($1, $2, $3, FALSE)
     RETURNING id, name, type, is_default, created_at, updated_at`,
    [userId, cleanName, type]
  );

  return { ...result.rows[0], transaction_count: 0 };
}

async function updateCategory(userId, categoryId, { name, type }) {
  const existing = await db.query(
    `SELECT id, name, type, is_default
     FROM expense_tracker.categories
     WHERE id = $1 AND user_id = $2`,
    [categoryId, userId]
  );

  if (existing.rows.length === 0) {
    throw new AppError('Category not found.', 404);
  }

  const current = existing.rows[0];
  const cleanName = name.trim();

  // Prevent changing type if transactions already rely on this category
  if (current.type !== type) {
    const txCheck = await db.query(
      'SELECT COUNT(*)::INTEGER AS count FROM expense_tracker.transactions WHERE category_id = $1 AND user_id = $2',
      [categoryId, userId]
    );
    if (txCheck.rows[0].count > 0) {
      throw new AppError(
        'Cannot change category type while existing transactions reference this category.',
        400
      );
    }
  }

  const duplicate = await db.query(
    `SELECT id FROM expense_tracker.categories
     WHERE user_id = $1 AND LOWER(name) = LOWER($2) AND type = $3 AND id <> $4`,
    [userId, cleanName, type, categoryId]
  );

  if (duplicate.rows.length > 0) {
    throw new AppError(`Another ${type} category named "${cleanName}" already exists.`, 409);
  }

  const result = await db.query(
    `UPDATE expense_tracker.categories
     SET name = $1, type = $2
     WHERE id = $3 AND user_id = $4
     RETURNING id, name, type, is_default, created_at, updated_at`,
    [cleanName, type, categoryId, userId]
  );

  return result.rows[0];
}

async function deleteCategory(userId, categoryId) {
  // Transactions referencing this category automatically have category_id set to NULL
  // via ON DELETE SET NULL, preserving historical financial records.
  const result = await db.query(
    `DELETE FROM expense_tracker.categories
     WHERE id = $1 AND user_id = $2
     RETURNING id, name, type`,
    [categoryId, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Category not found.', 404);
  }

  return result.rows[0];
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};

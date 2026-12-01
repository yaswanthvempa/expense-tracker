const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { seedDefaultCategoriesForUser } = require('../utils/defaultCategories');

function signToken(userId) {
  return jwt.sign({ userId }, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
  });
}

async function registerUser({ full_name, email, password, currency = 'INR' }) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await db.query(
    'SELECT id FROM expense_tracker.users WHERE LOWER(email) = $1',
    [normalizedEmail]
  );

  if (existing.rows.length > 0) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const client = await db.getClient();

  try {
    await client.query('BEGIN');

    const userResult = await client.query(
      `INSERT INTO expense_tracker.users (full_name, email, password_hash, currency)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, currency, monthly_income_goal, created_at`,
      [full_name.trim(), normalizedEmail, passwordHash, currency]
    );

    const user = userResult.rows[0];
    await seedDefaultCategoriesForUser(client, user.id);

    await client.query('COMMIT');

    const token = signToken(user.id);
    return { token, user };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const result = await db.query(
    `SELECT id, full_name, email, password_hash, currency, monthly_income_goal, created_at
     FROM expense_tracker.users
     WHERE LOWER(email) = $1`,
    [normalizedEmail]
  );

  if (result.rows.length === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const userRow = result.rows[0];
  const isPasswordValid = await bcrypt.compare(password, userRow.password_hash);

  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken(userRow.id);
  const { password_hash: _removed, ...safeUser } = userRow;

  return { token, user: safeUser };
}

module.exports = {
  registerUser,
  loginUser,
};

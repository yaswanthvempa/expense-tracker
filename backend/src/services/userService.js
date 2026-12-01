const bcrypt = require('bcrypt');
const db = require('../config/db');
const AppError = require('../utils/AppError');

async function getUserProfile(userId) {
  const result = await db.query(
    `SELECT id, full_name, email, currency, monthly_income_goal, created_at, updated_at
     FROM expense_tracker.users
     WHERE id = $1`,
    [userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('User profile not found.', 404);
  }

  return result.rows[0];
}

async function updateUserProfile(userId, { full_name, email, currency, monthly_income_goal }) {
  const normalizedEmail = email.trim().toLowerCase();

  const emailConflict = await db.query(
    `SELECT id FROM expense_tracker.users
     WHERE LOWER(email) = $1 AND id <> $2`,
    [normalizedEmail, userId]
  );

  if (emailConflict.rows.length > 0) {
    throw new AppError('Another account is already using this email address.', 409);
  }

  const goal = monthly_income_goal !== undefined && monthly_income_goal !== null && monthly_income_goal !== ''
    ? Number(monthly_income_goal)
    : 0;

  const result = await db.query(
    `UPDATE expense_tracker.users
     SET full_name = $1,
         email = $2,
         currency = $3,
         monthly_income_goal = $4
     WHERE id = $5
     RETURNING id, full_name, email, currency, monthly_income_goal, created_at, updated_at`,
    [full_name.trim(), normalizedEmail, currency, goal, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('User profile not found.', 404);
  }

  return result.rows[0];
}

async function changeUserPassword(userId, { current_password, new_password }) {
  const result = await db.query(
    'SELECT id, password_hash FROM expense_tracker.users WHERE id = $1',
    [userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('User not found.', 404);
  }

  const isMatch = await bcrypt.compare(current_password, result.rows[0].password_hash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 401);
  }

  const isSameAsOld = await bcrypt.compare(new_password, result.rows[0].password_hash);
  if (isSameAsOld) {
    throw new AppError('New password must be different from your current password.', 400);
  }

  const newHash = await bcrypt.hash(new_password, 10);
  await db.query(
    'UPDATE expense_tracker.users SET password_hash = $1 WHERE id = $2',
    [newHash, userId]
  );

  return { message: 'Password updated successfully.' };
}

module.exports = {
  getUserProfile,
  updateUserProfile,
  changeUserPassword,
};

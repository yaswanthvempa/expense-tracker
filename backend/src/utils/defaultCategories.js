const DEFAULT_EXPENSE_CATEGORIES = [
  'Food',
  'Transportation',
  'Shopping',
  'Entertainment',
  'Healthcare',
  'Education',
  'Bills',
  'Other',
];

const DEFAULT_INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Business',
  'Investments',
  'Other',
];

/**
 * Inserts the standard default categories for a newly registered user
 * inside an active PostgreSQL transaction client.
 */
async function seedDefaultCategoriesForUser(client, userId) {
  const rows = [
    ...DEFAULT_EXPENSE_CATEGORIES.map((name) => ({ name, type: 'expense' })),
    ...DEFAULT_INCOME_CATEGORIES.map((name) => ({ name, type: 'income' })),
  ];

  const values = [];
  const placeholders = rows.map((row, index) => {
    const base = index * 4;
    values.push(userId, row.name, row.type, true);
    return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4})`;
  });

  const sql = `
    INSERT INTO expense_tracker.categories (user_id, name, type, is_default)
    VALUES ${placeholders.join(', ')}
    ON CONFLICT (user_id, name, type) DO NOTHING
  `;

  await client.query(sql, values);
}

module.exports = {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  seedDefaultCategoriesForUser,
};

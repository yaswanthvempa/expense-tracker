const db = require('../config/db');
const budgetService = require('./budgetService');

async function getDashboardSummary(userId, { month, year }) {
  const now = new Date();
  const targetMonth = month ? Number(month) : now.getMonth() + 1;
  const targetYear = year ? Number(year) : now.getFullYear();

  const totalsResult = await db.query(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0)::NUMERIC(12, 2) AS total_income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0)::NUMERIC(12, 2) AS total_expenses,
       COALESCE(SUM(
         CASE WHEN type = 'income'
               AND EXTRACT(MONTH FROM transaction_date) = $2
               AND EXTRACT(YEAR FROM transaction_date) = $3
              THEN amount ELSE 0 END
       ), 0)::NUMERIC(12, 2) AS monthly_income,
       COALESCE(SUM(
         CASE WHEN type = 'expense'
               AND EXTRACT(MONTH FROM transaction_date) = $2
               AND EXTRACT(YEAR FROM transaction_date) = $3
              THEN amount ELSE 0 END
       ), 0)::NUMERIC(12, 2) AS monthly_spending
     FROM expense_tracker.transactions
     WHERE user_id = $1`,
    [userId, targetMonth, targetYear]
  );

  const recentResult = await db.query(
    `SELECT
       t.id,
       t.category_id,
       COALESCE(c.name, 'Uncategorized') AS category_name,
       t.type,
       t.amount,
       t.description,
       TO_CHAR(t.transaction_date, 'YYYY-MM-DD') AS transaction_date
     FROM expense_tracker.transactions t
     LEFT JOIN expense_tracker.categories c ON c.id = t.category_id
     WHERE t.user_id = $1
     ORDER BY t.transaction_date DESC, t.id DESC
     LIMIT 6`,
    [userId]
  );

  const budgets = await budgetService.listBudgets(userId, {
    month: targetMonth,
    year: targetYear,
  });

  const row = totalsResult.rows[0];
  const totalIncome = Number(row.total_income);
  const totalExpenses = Number(row.total_expenses);
  const monthlyIncome = Number(row.monthly_income);
  const monthlySpending = Number(row.monthly_spending);

  const totalBudgetLimit = budgets.reduce((sum, b) => sum + b.amount_limit, 0);
  const totalBudgetSpent = budgets.reduce((sum, b) => sum + b.spent, 0);

  return {
    period: {
      month: targetMonth,
      year: targetYear,
    },
    total_income: totalIncome,
    total_expenses: totalExpenses,
    available_balance: Number((totalIncome - totalExpenses).toFixed(2)),
    monthly_income: monthlyIncome,
    monthly_spending: monthlySpending,
    monthly_net: Number((monthlyIncome - monthlySpending).toFixed(2)),
    recent_transactions: recentResult.rows.map((tx) => ({
      ...tx,
      amount: Number(tx.amount),
    })),
    budgets,
    budget_overview: {
      total_limit: Number(totalBudgetLimit.toFixed(2)),
      total_spent: Number(totalBudgetSpent.toFixed(2)),
      utilization_percentage:
        totalBudgetLimit > 0 ? Number(((totalBudgetSpent / totalBudgetLimit) * 100).toFixed(1)) : 0,
    },
  };
}

async function getMonthlyOverview(userId, months = 6) {
  const safeMonths = Math.min(12, Math.max(1, Number(months) || 6));

  const result = await db.query(
    `WITH month_series AS (
       SELECT DATE_TRUNC('month', CURRENT_DATE) - (n || ' months')::INTERVAL AS month_start
       FROM generate_series(0, $2 - 1) AS n
     )
     SELECT
       TO_CHAR(ms.month_start, 'YYYY-MM') AS month_key,
       TO_CHAR(ms.month_start, 'Mon YY') AS label,
       COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0)::NUMERIC(12, 2) AS income,
       COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0)::NUMERIC(12, 2) AS expense
     FROM month_series ms
     LEFT JOIN expense_tracker.transactions t
       ON t.user_id = $1
       AND DATE_TRUNC('month', t.transaction_date) = ms.month_start
     GROUP BY ms.month_start
     ORDER BY ms.month_start ASC`,
    [userId, safeMonths]
  );

  return result.rows.map((row) => {
    const income = Number(row.income);
    const expense = Number(row.expense);
    return {
      month_key: row.month_key,
      label: row.label,
      income,
      expense,
      net: Number((income - expense).toFixed(2)),
    };
  });
}

async function getCategoryBreakdown(userId, { month, year, type = 'expense', scope = 'month' }) {
  const txType = type === 'income' ? 'income' : 'expense';
  const params = [userId, txType];
  let periodClause = '';

  if (scope !== 'all') {
    const now = new Date();
    const targetMonth = month ? Number(month) : now.getMonth() + 1;
    const targetYear = year ? Number(year) : now.getFullYear();
    params.push(targetMonth, targetYear);
    periodClause = 'AND EXTRACT(MONTH FROM t.transaction_date) = $3 AND EXTRACT(YEAR FROM t.transaction_date) = $4';
  }

  const result = await db.query(
    `SELECT
       COALESCE(c.id, 0) AS category_id,
       COALESCE(c.name, 'Uncategorized') AS category_name,
       SUM(t.amount)::NUMERIC(12, 2) AS total_amount,
       COUNT(t.id)::INTEGER AS transaction_count
     FROM expense_tracker.transactions t
     LEFT JOIN expense_tracker.categories c ON c.id = t.category_id
     WHERE t.user_id = $1 AND t.type = $2 ${periodClause}
     GROUP BY COALESCE(c.id, 0), COALESCE(c.name, 'Uncategorized')
     ORDER BY total_amount DESC`,
    params
  );

  const grandTotal = result.rows.reduce((sum, row) => sum + Number(row.total_amount), 0);

  return {
    type: txType,
    total: Number(grandTotal.toFixed(2)),
    categories: result.rows.map((row) => {
      const amount = Number(row.total_amount);
      return {
        category_id: Number(row.category_id),
        category_name: row.category_name,
        total_amount: amount,
        transaction_count: row.transaction_count,
        percentage: grandTotal > 0 ? Number(((amount / grandTotal) * 100).toFixed(1)) : 0,
      };
    }),
  };
}

module.exports = {
  getDashboardSummary,
  getMonthlyOverview,
  getCategoryBreakdown,
};

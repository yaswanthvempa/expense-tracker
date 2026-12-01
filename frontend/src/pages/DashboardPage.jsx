import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import useAuth from '../hooks/useAuth';
import {
  getCategoryBreakdown,
  getDashboardSummary,
  getMonthlyOverview,
} from '../services/dashboardService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, formatDate, getMonthLabel, MONTHS } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const CHART_COLORS = [
  '#52745A',
  '#89A38C',
  '#C49B63',
  '#BA6862',
  '#6E8394',
  '#A59B8F',
  '#3F5B46',
  '#D0B284',
];

export default function DashboardPage() {
  const { user } = useAuth();
  const currency = user?.currency || 'INR';

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [summary, setSummary] = useState(null);
  const [monthlyData, setMonthlyData] = useState([]);
  const [categoryData, setCategoryData] = useState({ total: 0, categories: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sumRes, monthlyRes, catRes] = await Promise.all([
        getDashboardSummary({ month, year }),
        getMonthlyOverview(6),
        getCategoryBreakdown({ month, year, type: 'expense', scope: 'month' }),
      ]);
      setSummary(sumRes);
      setMonthlyData(monthlyRes);
      setCategoryData(catRes);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const yearOptions = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Financial Overview</h1>
          <p className="page-subtitle">
            Summary for {getMonthLabel(month)} {year} and all-time account totals.
          </p>
        </div>

        <div className="header-actions">
          <select
            aria-label="Select month"
            className="form-select"
            style={{ width: 'auto' }}
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Select year"
            className="form-select"
            style={{ width: 'auto' }}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <Link to="/transactions/new" className="btn btn-primary">
            + Add Transaction
          </Link>
        </div>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      {loading || !summary ? (
        <LoadingSpinner label="Loading your financial overview..." />
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="kpi-grid">
            <div className="kpi-card highlight">
              <div className="kpi-label">Available Balance</div>
              <div
                className={`kpi-value ${summary.available_balance < 0 ? 'negative' : 'positive'}`}
              >
                {formatCurrency(summary.available_balance, currency)}
              </div>
              <div className="kpi-meta">All-time income minus expenses</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Total Income</div>
              <div className="kpi-value positive">
                {formatCurrency(summary.total_income, currency)}
              </div>
              <div className="kpi-meta">
                {getMonthLabel(month)}: {formatCurrency(summary.monthly_income, currency)}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">Total Expenses</div>
              <div className="kpi-value negative">
                {formatCurrency(summary.total_expenses, currency)}
              </div>
              <div className="kpi-meta">All recorded spending</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-label">{getMonthLabel(month)} Spending</div>
              <div className="kpi-value">{formatCurrency(summary.monthly_spending, currency)}</div>
              <div className="kpi-meta">
                Net this month:{' '}
                <strong
                  style={{
                    color: summary.monthly_net >= 0 ? 'var(--positive)' : 'var(--danger)',
                  }}
                >
                  {formatCurrency(summary.monthly_net, currency)}
                </strong>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid-charts">
            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Income vs. Expenses (6 Months)</h2>
                  <p className="card-subtitle">Monthly cashflow comparison</p>
                </div>
                <Link to="/reports" className="btn btn-ghost">
                  Full Report →
                </Link>
              </div>

              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#777777', fontSize: 12 }} axisLine={false} />
                    <YAxis tick={{ fill: '#777777', fontSize: 12 }} axisLine={false} width={68} />
                    <Tooltip
                      formatter={(value) => formatCurrency(value, currency)}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E5E3DD',
                        borderRadius: '6px',
                        fontSize: '13px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12.5px' }} />
                    <Bar dataKey="income" name="Income" fill="#52745A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expense" name="Expenses" fill="#BA6862" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Spending by Category</h2>
                  <p className="card-subtitle">
                    {getMonthLabel(month)} {year} expenses
                  </p>
                </div>
              </div>

              {categoryData.categories.length === 0 ? (
                <EmptyState
                  title="No expenses this month"
                  description="Add an expense transaction to see category distribution."
                />
              ) : (
                <>
                  <div style={{ width: '100%', height: 210 }}>
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie
                          data={categoryData.categories}
                          dataKey="total_amount"
                          nameKey="category_name"
                          innerRadius={52}
                          outerRadius={82}
                          paddingAngle={2}
                        >
                          {categoryData.categories.map((entry, idx) => (
                            <Cell
                              key={entry.category_name}
                              fill={CHART_COLORS[idx % CHART_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => formatCurrency(value, currency)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                    {categoryData.categories.slice(0, 5).map((cat, idx) => (
                      <div
                        key={cat.category_name}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: '13px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              width: '10px',
                              height: '10px',
                              borderRadius: '2px',
                              backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                              display: 'inline-block',
                            }}
                          />
                          <span>{cat.category_name}</span>
                        </div>
                        <span className="tabular-nums" style={{ fontWeight: 500 }}>
                          {formatCurrency(cat.total_amount, currency)} ({cat.percentage}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>

          {/* Budget Utilization & Recent Transactions */}
          <div className="grid-2">
            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Budget Utilization</h2>
                  <p className="card-subtitle">
                    {summary.budgets.length > 0
                      ? `${summary.budget_overview.utilization_percentage}% of total monthly budget used`
                      : `No budgets set for ${getMonthLabel(month)} ${year}`}
                  </p>
                </div>
                <Link to="/budgets" className="btn btn-ghost">
                  Manage →
                </Link>
              </div>

              {summary.budgets.length === 0 ? (
                <EmptyState
                  title="No budgets configured"
                  description="Set spending limits for your expense categories to avoid overspending."
                  action={
                    <Link to="/budgets" className="btn btn-secondary btn-sm">
                      Create Budget
                    </Link>
                  }
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {summary.budgets.map((b) => (
                    <div key={b.id}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '13px',
                          marginBottom: '6px',
                        }}
                      >
                        <strong>{b.category_name}</strong>
                        <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                          {formatCurrency(b.spent, currency)} / {formatCurrency(b.amount_limit, currency)}
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className={`progress-fill ${b.status}`}
                          style={{ width: `${Math.min(100, b.percentage)}%` }}
                        />
                      </div>
                      {b.status !== 'ok' ? (
                        <div
                          style={{
                            marginTop: '4px',
                            fontSize: '12px',
                            color: b.status === 'exceeded' ? 'var(--danger)' : 'var(--warning)',
                          }}
                        >
                          {b.status === 'exceeded'
                            ? `Over budget by ${formatCurrency(Math.abs(b.remaining), currency)}`
                            : `Approaching limit (${b.percentage}% used)`}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Recent Transactions</h2>
                  <p className="card-subtitle">Latest activity across your account</p>
                </div>
                <Link to="/transactions" className="btn btn-ghost">
                  View All →
                </Link>
              </div>

              {summary.recent_transactions.length === 0 ? (
                <EmptyState
                  title="No transactions yet"
                  description="Record your first income or expense to populate your activity feed."
                  action={
                    <Link to="/transactions/new" className="btn btn-primary btn-sm">
                      + Add Transaction
                    </Link>
                  }
                />
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Category</th>
                        <th>Description</th>
                        <th className="text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.recent_transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                            {formatDate(tx.transaction_date)}
                          </td>
                          <td>
                            <span className="badge badge-neutral">{tx.category_name}</span>
                          </td>
                          <td style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {tx.description || '—'}
                          </td>
                          <td
                            className="text-right tabular-nums"
                            style={{
                              fontWeight: 600,
                              color: tx.type === 'income' ? 'var(--positive)' : 'var(--danger)',
                            }}
                          >
                            {tx.type === 'income' ? '+' : '-'}
                            {formatCurrency(tx.amount, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

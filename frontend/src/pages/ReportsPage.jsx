import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { getCategoryBreakdown, getMonthlyOverview } from '../services/dashboardService';
import { getTransactions } from '../services/transactionService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, getMonthLabel, MONTHS } from '../utils/formatters';
import { exportTransactionsToCsv } from '../utils/csvExport';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function ReportsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency || 'INR';

  const now = new Date();
  const [monthsRange, setMonthsRange] = useState(6);
  const [breakdownScope, setBreakdownScope] = useState('month');
  const [breakdownType, setBreakdownType] = useState('expense');
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [monthlyRows, setMonthlyRows] = useState([]);
  const [breakdown, setBreakdown] = useState({ total: 0, categories: [] });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [mRes, cRes] = await Promise.all([
        getMonthlyOverview(monthsRange),
        getCategoryBreakdown({
          month,
          year,
          type: breakdownType,
          scope: breakdownScope,
        }),
      ]);
      setMonthlyRows(mRes);
      setBreakdown(cRes);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [monthsRange, month, year, breakdownType, breakdownScope]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleExportPeriodCsv = async () => {
    setExporting(true);
    try {
      const params = { export_all: 'true' };
      if (breakdownScope === 'month') {
        const paddedMonth = String(month).padStart(2, '0');
        const lastDay = new Date(year, month, 0).getDate();
        params.start_date = `${year}-${paddedMonth}-01`;
        params.end_date = `${year}-${paddedMonth}-${String(lastDay).padStart(2, '0')}`;
      }
      const res = await getTransactions(params);
      if (res.transactions.length === 0) {
        showToast('No transactions found in the selected period.', 'error');
        return;
      }
      exportTransactionsToCsv(
        res.transactions,
        `ledgerleaf-report-${breakdownScope === 'month' ? `${year}-${month}` : 'all-time'}.csv`
      );
      showToast(`Exported ${res.transactions.length} transactions.`);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setExporting(false);
    }
  };

  const yearOptions = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports &amp; Analytics</h1>
          <p className="page-subtitle">
            Review multi-month cashflow trends, savings performance, and category distribution.
          </p>
        </div>

        <div className="header-actions">
          <select
            aria-label="Months range"
            className="form-select"
            style={{ width: 'auto' }}
            value={monthsRange}
            onChange={(e) => setMonthsRange(Number(e.target.value))}
          >
            <option value={6}>Last 6 Months</option>
            <option value={12}>Last 12 Months</option>
          </select>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleExportPeriodCsv}
            disabled={exporting}
          >
            {exporting ? 'Exporting...' : 'Export Period CSV'}
          </button>
        </div>
      </div>

      {error ? <div className="alert alert-error">{error}</div> : null}

      {loading ? (
        <LoadingSpinner label="Generating analytics..." />
      ) : (
        <>
          {/* Trend Chart */}
          <section className="card" style={{ marginBottom: '20px' }}>
            <div className="card-header">
              <div>
                <h2 className="card-title">Cashflow &amp; Net Savings Trend</h2>
                <p className="card-subtitle">Income, expenses, and net balance over {monthsRange} months</p>
              </div>
            </div>

            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <ComposedChart data={monthlyRows} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#777777', fontSize: 12 }} axisLine={false} />
                  <YAxis tick={{ fill: '#777777', fontSize: 12 }} axisLine={false} width={70} />
                  <Tooltip
                    formatter={(value) => formatCurrency(value, currency)}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E5E3DD',
                      borderRadius: '6px',
                      fontSize: '13px',
                    }}
                  />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#52745A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#BA6862" radius={[4, 4, 0, 0]} />
                  <Line
                    type="monotone"
                    dataKey="net"
                    name="Net Savings"
                    stroke="#252525"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="grid-2">
            {/* Monthly Cashflow Table */}
            <section className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Monthly Cashflow Statement</h2>
                  <p className="card-subtitle">Month-by-month breakdown</p>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th className="text-right">Income</th>
                      <th className="text-right">Expenses</th>
                      <th className="text-right">Net Savings</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyRows.map((row) => (
                      <tr key={row.month_key}>
                        <td>
                          <strong>{row.label}</strong>
                        </td>
                        <td className="text-right tabular-nums" style={{ color: 'var(--positive)' }}>
                          {formatCurrency(row.income, currency)}
                        </td>
                        <td className="text-right tabular-nums" style={{ color: 'var(--danger)' }}>
                          {formatCurrency(row.expense, currency)}
                        </td>
                        <td
                          className="text-right tabular-nums"
                          style={{
                            fontWeight: 600,
                            color: row.net >= 0 ? 'var(--positive)' : 'var(--danger)',
                          }}
                        >
                          {formatCurrency(row.net, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Category Breakdown Table & Bar Chart */}
            <section className="card">
              <div className="card-header" style={{ flexWrap: 'wrap' }}>
                <div>
                  <h2 className="card-title">Category Breakdown</h2>
                  <p className="card-subtitle">
                    Total {breakdownType}:{' '}
                    <strong className="tabular-nums">{formatCurrency(breakdown.total, currency)}</strong>
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <select
                    aria-label="Category type"
                    className="form-select"
                    style={{ width: 'auto', padding: '5px 9px' }}
                    value={breakdownType}
                    onChange={(e) => setBreakdownType(e.target.value)}
                  >
                    <option value="expense">Expenses</option>
                    <option value="income">Income</option>
                  </select>

                  <select
                    aria-label="Scope"
                    className="form-select"
                    style={{ width: 'auto', padding: '5px 9px' }}
                    value={breakdownScope}
                    onChange={(e) => setBreakdownScope(e.target.value)}
                  >
                    <option value="month">Single Month</option>
                    <option value="all">All Time</option>
                  </select>

                  {breakdownScope === 'month' ? (
                    <>
                      <select
                        aria-label="Breakdown month"
                        className="form-select"
                        style={{ width: 'auto', padding: '5px 9px' }}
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
                        aria-label="Breakdown year"
                        className="form-select"
                        style={{ width: 'auto', padding: '5px 9px' }}
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                      >
                        {yearOptions.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </>
                  ) : null}
                </div>
              </div>

              {breakdown.categories.length === 0 ? (
                <EmptyState
                  title={`No ${breakdownType} data`}
                  description={`No ${breakdownType} transactions found for ${
                    breakdownScope === 'month' ? `${getMonthLabel(month)} ${year}` : 'all time'
                  }.`}
                />
              ) : (
                <>
                  <div style={{ width: '100%', height: 210, marginBottom: '12px' }}>
                    <ResponsiveContainer>
                      <BarChart
                        data={breakdown.categories}
                        layout="vertical"
                        margin={{ top: 4, right: 16, left: 20, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#ECEAE4" horizontal={false} />
                        <XAxis type="number" tick={{ fill: '#777777', fontSize: 12 }} />
                        <YAxis
                          type="category"
                          dataKey="category_name"
                          tick={{ fill: '#252525', fontSize: 12 }}
                          width={95}
                        />
                        <Tooltip formatter={(value) => formatCurrency(value, currency)} />
                        <Bar
                          dataKey="total_amount"
                          name="Total"
                          fill={breakdownType === 'income' ? '#52745A' : '#BA6862'}
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Category</th>
                          <th className="text-right">Entries</th>
                          <th className="text-right">Share</th>
                          <th className="text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {breakdown.categories.map((cat) => (
                          <tr key={cat.category_name}>
                            <td>{cat.category_name}</td>
                            <td className="text-right tabular-nums">{cat.transaction_count}</td>
                            <td className="text-right tabular-nums">{cat.percentage}%</td>
                            <td className="text-right tabular-nums" style={{ fontWeight: 600 }}>
                              {formatCurrency(cat.total_amount, currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

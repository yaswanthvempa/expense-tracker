import { useCallback, useEffect, useMemo, useState } from 'react';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import {
  createBudget,
  deleteBudget,
  getBudgets,
  updateBudget,
} from '../services/budgetService';
import { getCategories } from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, getMonthLabel, MONTHS } from '../utils/formatters';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';

export default function BudgetsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency || 'INR';

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [budgets, setBudgets] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create form
  const [categoryId, setCategoryId] = useState('');
  const [amountLimit, setAmountLimit] = useState('');
  const [creating, setCreating] = useState(false);

  // Edit state
  const [editingId, setEditingId] = useState(null);
  const [editLimit, setEditLimit] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [budgetList, cats] = await Promise.all([
        getBudgets({ month, year }),
        getCategories('expense'),
      ]);
      setBudgets(budgetList);
      setExpenseCategories(cats);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const availableCategories = useMemo(() => {
    const budgetedIds = new Set(budgets.map((b) => b.category_id));
    return expenseCategories.filter((c) => !budgetedIds.has(c.id));
  }, [expenseCategories, budgets]);

  useEffect(() => {
    if (availableCategories.length > 0) {
      setCategoryId(String(availableCategories[0].id));
    } else {
      setCategoryId('');
    }
  }, [availableCategories]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const limitVal = Number(amountLimit);
    if (!categoryId) {
      showToast('Select an expense category.', 'error');
      return;
    }
    if (!amountLimit || Number.isNaN(limitVal) || limitVal <= 0) {
      showToast('Budget limit must be greater than zero.', 'error');
      return;
    }

    setCreating(true);
    try {
      await createBudget({
        category_id: Number(categoryId),
        amount_limit: limitVal,
        month,
        year,
      });
      setAmountLimit('');
      showToast('Monthly budget created.');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleSaveEdit = async (id) => {
    const limitVal = Number(editLimit);
    if (!editLimit || Number.isNaN(limitVal) || limitVal <= 0) {
      showToast('Budget limit must be greater than zero.', 'error');
      return;
    }

    setSavingEdit(true);
    try {
      await updateBudget(id, { amount_limit: limitVal });
      setEditingId(null);
      showToast('Budget limit updated.');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBudget(deleteTarget.id);
      setDeleteTarget(null);
      showToast('Budget removed.');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const totals = useMemo(() => {
    const totalLimit = budgets.reduce((s, b) => s + b.amount_limit, 0);
    const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
    return {
      limit: totalLimit,
      spent: totalSpent,
      remaining: totalLimit - totalSpent,
    };
  }, [budgets]);

  const yearOptions = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Monthly Budgets</h1>
          <p className="page-subtitle">
            Set category spending caps for {getMonthLabel(month)} {year} and monitor real-time utilization.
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
        </div>
      </div>

      {/* Add Budget Form */}
      <section className="card" style={{ marginBottom: '20px' }}>
        <h2 className="card-title" style={{ marginBottom: '12px' }}>
          Set Budget Limit for {getMonthLabel(month)} {year}
        </h2>
        <form
          onSubmit={handleCreate}
          style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end' }}
        >
          <div className="form-group" style={{ flex: '1 1 200px', marginBottom: 0 }}>
            <label className="form-label" htmlFor="budget-cat">
              Expense Category
            </label>
            <select
              id="budget-cat"
              className="form-select"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={availableCategories.length === 0}
            >
              {availableCategories.length === 0 ? (
                <option value="">All expense categories already budgeted</option>
              ) : (
                availableCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="form-group" style={{ width: '200px', marginBottom: 0 }}>
            <label className="form-label" htmlFor="budget-limit">
              Spending Limit
            </label>
            <input
              id="budget-limit"
              type="number"
              min="1"
              step="0.01"
              placeholder="e.g., 8000"
              className="form-input tabular-nums"
              value={amountLimit}
              onChange={(e) => setAmountLimit(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={creating || availableCategories.length === 0}
          >
            {creating ? 'Creating...' : 'Create Budget'}
          </button>
        </form>
      </section>

      {error ? <div className="alert alert-error">{error}</div> : null}

      {loading ? (
        <LoadingSpinner label="Loading budgets..." />
      ) : budgets.length === 0 ? (
        <EmptyState
          title={`No budgets set for ${getMonthLabel(month)} ${year}`}
          description="Choose an expense category above and set a spending cap to track your monthly progress."
        />
      ) : (
        <>
          <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div className="kpi-card">
              <div className="kpi-label">Total Monthly Budget</div>
              <div className="kpi-value">{formatCurrency(totals.limit, currency)}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Spent in Budgeted Categories</div>
              <div className="kpi-value">{formatCurrency(totals.spent, currency)}</div>
            </div>
            <div className="kpi-card highlight">
              <div className="kpi-label">Remaining Budget</div>
              <div className={`kpi-value ${totals.remaining < 0 ? 'negative' : 'positive'}`}>
                {formatCurrency(totals.remaining, currency)}
              </div>
            </div>
          </div>

          <div className="grid-2">
            {budgets.map((budget) => {
              const barWidth = Math.min(100, budget.percentage);
              return (
                <article key={budget.id} className="card">
                  <div className="card-header" style={{ marginBottom: '10px' }}>
                    <div>
                      <h3 className="card-title">{budget.category_name}</h3>
                      <span className="card-subtitle">
                        {getMonthLabel(budget.month)} {budget.year}
                      </span>
                    </div>

                    {budget.status === 'exceeded' ? (
                      <span className="badge badge-expense">Over limit ({budget.percentage}%)</span>
                    ) : budget.status === 'warning' ? (
                      <span className="badge badge-warning">Approaching limit ({budget.percentage}%)</span>
                    ) : (
                      <span className="badge badge-income">On track ({budget.percentage}%)</span>
                    )}
                  </div>

                  <div className="progress-track" style={{ marginBottom: '12px' }}>
                    <div
                      className={`progress-fill ${budget.status}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                      marginBottom: '14px',
                    }}
                  >
                    <span>
                      Spent: <strong className="tabular-nums">{formatCurrency(budget.spent, currency)}</strong>
                    </span>
                    <span>
                      Limit: <strong className="tabular-nums">{formatCurrency(budget.amount_limit, currency)}</strong>
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: '12px',
                      borderTop: '1px solid var(--border-color)',
                      fontSize: '13px',
                    }}
                  >
                    <span
                      className="tabular-nums"
                      style={{
                        color: budget.remaining < 0 ? 'var(--danger)' : 'var(--text-secondary)',
                        fontWeight: 500,
                      }}
                    >
                      {budget.remaining < 0
                        ? `Exceeded by ${formatCurrency(Math.abs(budget.remaining), currency)}`
                        : `${formatCurrency(budget.remaining, currency)} remaining`}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {editingId === budget.id ? (
                        <>
                          <input
                            type="number"
                            min="1"
                            step="0.01"
                            className="form-input tabular-nums"
                            style={{ width: '105px', padding: '5px 8px' }}
                            value={editLimit}
                            onChange={(e) => setEditLimit(e.target.value)}
                          />
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={savingEdit}
                            onClick={() => handleSaveEdit(budget.id)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => {
                              setEditingId(budget.id);
                              setEditLimit(String(budget.amount_limit));
                            }}
                          >
                            Edit Limit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-ghost"
                            onClick={() => setDeleteTarget(budget)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Monthly Budget"
        message={`Remove the ${deleteTarget?.category_name} budget for ${getMonthLabel(
          deleteTarget?.month
        )} ${deleteTarget?.year}?`}
        confirmLabel="Delete Budget"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { deleteTransaction, getTransactions } from '../services/transactionService';
import { getCategories } from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import { formatCurrency, formatDate } from '../utils/formatters';
import { exportTransactionsToCsv } from '../utils/csvExport';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';

const INITIAL_FILTERS = {
  search: '',
  type: '',
  category_id: '',
  start_date: '',
  end_date: '',
  sort_by: 'transaction_date',
  sort_order: 'desc',
};

export default function TransactionsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const currency = user?.currency || 'INR';

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({
    transactions: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    totals: { income: 0, expense: 0, net: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch(() => {});
  }, []);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getTransactions({ ...filters, page, limit: 10 });
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const updateFilter = (field, value) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setPage(1);
    setFilters(INITIAL_FILTERS);
  };

  const handleSortChange = (value) => {
    const [sort_by, sort_order] = value.split(':');
    setPage(1);
    setFilters((prev) => ({ ...prev, sort_by, sort_order }));
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const result = await getTransactions({ ...filters, export_all: 'true' });
      if (result.transactions.length === 0) {
        showToast('No transactions match your current filters.', 'error');
        return;
      }
      exportTransactionsToCsv(result.transactions, `ledgerleaf-transactions-${new Date().toISOString().slice(0, 10)}.csv`);
      showToast(`Exported ${result.transactions.length} transactions to CSV.`);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to export CSV.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTransaction(deleteTarget.id);
      showToast('Transaction deleted.');
      setDeleteTarget(null);
      loadTransactions();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const visibleCategories = filters.type
    ? categories.filter((c) => c.type === filters.type)
    : categories;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="page-subtitle">Search, filter, sort, and export your complete financial ledger.</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportCsv}
            disabled={exporting}
          >
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <Link to="/transactions/new" className="btn btn-primary">
            + Add Transaction
          </Link>
        </div>
      </div>

      {/* Filters Card */}
      <section className="card" style={{ marginBottom: '18px' }}>
        <div className="filter-bar">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="tx-search">
              Search
            </label>
            <input
              id="tx-search"
              type="text"
              placeholder="Description or category..."
              className="form-input"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="tx-filter-type">
              Type
            </label>
            <select
              id="tx-filter-type"
              className="form-select"
              value={filters.type}
              onChange={(e) => {
                setPage(1);
                setFilters((prev) => ({ ...prev, type: e.target.value, category_id: '' }));
              }}
            >
              <option value="">All Types</option>
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="tx-filter-cat">
              Category
            </label>
            <select
              id="tx-filter-cat"
              className="form-select"
              value={filters.category_id}
              onChange={(e) => updateFilter('category_id', e.target.value)}
            >
              <option value="">All Categories</option>
              {visibleCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} ({cat.type})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="tx-start-date">
              From Date
            </label>
            <input
              id="tx-start-date"
              type="date"
              className="form-input"
              value={filters.start_date}
              onChange={(e) => updateFilter('start_date', e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="tx-end-date">
              To Date
            </label>
            <input
              id="tx-end-date"
              type="date"
              className="form-input"
              value={filters.end_date}
              onChange={(e) => updateFilter('end_date', e.target.value)}
            />
          </div>

          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            Reset
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginTop: '14px',
            paddingTop: '14px',
            borderTop: '1px solid var(--border-color)',
            fontSize: '13px',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
            <span>
              Matching: <strong>{data.pagination.total}</strong>
            </span>
            <span>
              Income:{' '}
              <strong className="tabular-nums" style={{ color: 'var(--positive)' }}>
                {formatCurrency(data.totals.income, currency)}
              </strong>
            </span>
            <span>
              Expenses:{' '}
              <strong className="tabular-nums" style={{ color: 'var(--danger)' }}>
                {formatCurrency(data.totals.expense, currency)}
              </strong>
            </span>
            <span>
              Net:{' '}
              <strong className="tabular-nums">
                {formatCurrency(data.totals.net, currency)}
              </strong>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label htmlFor="tx-sort" style={{ color: 'var(--text-secondary)' }}>
              Sort by:
            </label>
            <select
              id="tx-sort"
              className="form-select"
              style={{ width: 'auto', padding: '6px 10px' }}
              value={`${filters.sort_by}:${filters.sort_order}`}
              onChange={(e) => handleSortChange(e.target.value)}
            >
              <option value="transaction_date:desc">Date (Newest first)</option>
              <option value="transaction_date:asc">Date (Oldest first)</option>
              <option value="amount:desc">Amount (High to Low)</option>
              <option value="amount:asc">Amount (Low to High)</option>
            </select>
          </div>
        </div>
      </section>

      {error ? <div className="alert alert-error">{error}</div> : null}

      <section className="card">
        {loading ? (
          <LoadingSpinner label="Loading transactions..." />
        ) : data.transactions.length === 0 ? (
          <EmptyState
            title="No transactions found"
            description="Try adjusting your filters or record your first income or expense."
            action={
              <Link to="/transactions/new" className="btn btn-primary">
                + Add Transaction
              </Link>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Type</th>
                    <th className="text-right">Amount</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDate(tx.transaction_date)}</td>
                      <td>
                        <span className="badge badge-neutral">{tx.category_name}</span>
                      </td>
                      <td style={{ color: tx.description ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                        {tx.description || '—'}
                      </td>
                      <td>
                        <span className={`badge badge-${tx.type}`}>
                          {tx.type === 'income' ? 'Income' : 'Expense'}
                        </span>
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
                      <td className="text-right" style={{ whiteSpace: 'nowrap' }}>
                        <Link to={`/transactions/${tx.id}/edit`} className="btn btn-ghost">
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger-ghost"
                          onClick={() => setDeleteTarget(tx)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination-bar">
              <span>
                Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} total)
              </span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={data.pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={data.pagination.page >= data.pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Transaction"
        message={`Are you sure you want to delete this ${deleteTarget?.type} of ${
          deleteTarget ? formatCurrency(deleteTarget.amount, currency) : ''
        }? This action cannot be undone.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

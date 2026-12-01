import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../context/ToastContext';
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmModal from '../components/ConfirmModal';

export default function CategoriesPage() {
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create form
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('expense');
  const [creating, setCreating] = useState(false);

  // Edit inline state
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState('expense');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await getCategories();
      setCategories(list);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) {
      showToast('Category name is required.', 'error');
      return;
    }

    setCreating(true);
    try {
      await createCategory({ name: newName.trim(), type: newType });
      setNewName('');
      showToast('Category created.');
      loadCategories();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (cat) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditType(cat.type);
  };

  const handleSaveEdit = async (id) => {
    if (!editName.trim()) {
      showToast('Category name cannot be empty.', 'error');
      return;
    }
    setSavingEdit(true);
    try {
      await updateCategory(id, { name: editName.trim(), type: editType });
      setEditingId(null);
      showToast('Category updated.');
      loadCategories();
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
      await deleteCategory(deleteTarget.id);
      showToast('Category deleted. Existing transactions were preserved.');
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const incomeCategories = categories.filter((c) => c.type === 'income');

  const renderCategoryList = (title, items) => (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">{title}</h2>
          <p className="card-subtitle">{items.length} categories configured</p>
        </div>
      </div>

      {items.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px' }}>No categories yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Origin</th>
                <th className="text-right">Transactions</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((cat) => (
                <tr key={cat.id}>
                  <td>
                    {editingId === cat.id ? (
                      <input
                        type="text"
                        className="form-input"
                        style={{ padding: '5px 8px', maxWidth: '180px' }}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                      />
                    ) : (
                      <strong>{cat.name}</strong>
                    )}
                  </td>
                  <td>
                    <span className="badge badge-neutral">
                      {cat.is_default ? 'Default' : 'Custom'}
                    </span>
                  </td>
                  <td className="text-right tabular-nums">{cat.transaction_count}</td>
                  <td className="text-right" style={{ whiteSpace: 'nowrap' }}>
                    {editingId === cat.id ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={savingEdit}
                          onClick={() => handleSaveEdit(cat.id)}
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
                          onClick={() => startEdit(cat)}
                        >
                          Rename
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-ghost"
                          onClick={() => setDeleteTarget(cat)}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Categories</h1>
          <p className="page-subtitle">
            Organize income and expense categories. Deleting a category preserves transaction history.
          </p>
        </div>
      </div>

      <section className="card" style={{ marginBottom: '20px' }}>
        <h2 className="card-title" style={{ marginBottom: '12px' }}>
          Add Custom Category
        </h2>
        <form
          onSubmit={handleCreate}
          style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end' }}
        >
          <div className="form-group" style={{ flex: '1 1 220px', marginBottom: 0 }}>
            <label className="form-label" htmlFor="cat-name">
              Category Name
            </label>
            <input
              id="cat-name"
              type="text"
              maxLength={50}
              placeholder="e.g., Subscriptions or Bonus"
              className="form-input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ width: '160px', marginBottom: 0 }}>
            <label className="form-label" htmlFor="cat-type">
              Type
            </label>
            <select
              id="cat-type"
              className="form-select"
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={creating}>
            {creating ? 'Adding...' : 'Add Category'}
          </button>
        </form>
      </section>

      {error ? <div className="alert alert-error">{error}</div> : null}

      {loading ? (
        <LoadingSpinner label="Loading categories..." />
      ) : (
        <div className="grid-2">
          {renderCategoryList('Expense Categories', expenseCategories)}
          {renderCategoryList('Income Categories', incomeCategories)}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Delete "${deleteTarget?.name}"? Any existing transactions under this category will remain intact and appear as "Uncategorized". Any monthly budget linked to this category will also be removed.`}
        confirmLabel="Delete Category"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

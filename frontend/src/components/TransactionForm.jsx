import { useEffect, useMemo, useState } from 'react';
import { getTodayISO } from '../utils/formatters';

export default function TransactionForm({
  categories = [],
  initialValues = null,
  onSubmit,
  onCancel,
  submitLabel = 'Save Transaction',
  submitting = false,
  serverError = '',
}) {
  const [type, setType] = useState(initialValues?.type || 'expense');
  const [amount, setAmount] = useState(
    initialValues?.amount !== undefined ? String(initialValues.amount) : ''
  );
  const [categoryId, setCategoryId] = useState(
    initialValues?.category_id ? String(initialValues.category_id) : ''
  );
  const [transactionDate, setTransactionDate] = useState(
    initialValues?.transaction_date || getTodayISO()
  );
  const [description, setDescription] = useState(initialValues?.description || '');
  const [errors, setErrors] = useState({});

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  // When type changes or categories load, ensure a valid category for that type is selected
  useEffect(() => {
    if (filteredCategories.length === 0) {
      setCategoryId('');
      return;
    }
    const stillValid = filteredCategories.some((c) => String(c.id) === String(categoryId));
    if (!stillValid) {
      setCategoryId(String(filteredCategories[0].id));
    }
  }, [filteredCategories, categoryId]);

  const validate = () => {
    const nextErrors = {};
    const numAmount = Number(amount);

    if (!amount || Number.isNaN(numAmount) || numAmount <= 0) {
      nextErrors.amount = 'Enter an amount greater than zero.';
    }
    if (!categoryId) {
      nextErrors.category_id = 'Please select a category.';
    }
    if (!transactionDate) {
      nextErrors.transaction_date = 'Transaction date is required.';
    }
    if (description.length > 255) {
      nextErrors.description = 'Description cannot exceed 255 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      type,
      amount: Number(amount),
      category_id: Number(categoryId),
      transaction_date: transactionDate,
      description: description.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {serverError ? <div className="alert alert-error">{serverError}</div> : null}

      <div className="form-group">
        <label className="form-label">Transaction Type</label>
        <div className="segmented-control">
          <button
            type="button"
            className={`segment-btn expense ${type === 'expense' ? 'active' : ''}`}
            onClick={() => setType('expense')}
          >
            Expense
          </button>
          <button
            type="button"
            className={`segment-btn income ${type === 'income' ? 'active' : ''}`}
            onClick={() => setType('income')}
          >
            Income
          </button>
        </div>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label className="form-label" htmlFor="tx-amount">
            Amount
          </label>
          <input
            id="tx-amount"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            className={`form-input tabular-nums ${errors.amount ? 'has-error' : ''}`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          {errors.amount ? <span className="field-error">{errors.amount}</span> : null}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="tx-date">
            Date
          </label>
          <input
            id="tx-date"
            type="date"
            className={`form-input ${errors.transaction_date ? 'has-error' : ''}`}
            value={transactionDate}
            onChange={(e) => setTransactionDate(e.target.value)}
          />
          {errors.transaction_date ? (
            <span className="field-error">{errors.transaction_date}</span>
          ) : null}
        </div>

        <div className="form-group full">
          <label className="form-label" htmlFor="tx-category">
            Category
          </label>
          <select
            id="tx-category"
            className={`form-select ${errors.category_id ? 'has-error' : ''}`}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {filteredCategories.length === 0 ? (
              <option value="">No {type} categories available</option>
            ) : (
              filteredCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))
            )}
          </select>
          {errors.category_id ? <span className="field-error">{errors.category_id}</span> : null}
        </div>

        <div className="form-group full">
          <label className="form-label" htmlFor="tx-description">
            Description / Note <span className="form-hint">(optional, max 255 chars)</span>
          </label>
          <input
            id="tx-description"
            type="text"
            maxLength={255}
            placeholder={type === 'expense' ? 'e.g., Weekly groceries' : 'e.g., Monthly salary'}
            className={`form-input ${errors.description ? 'has-error' : ''}`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <span className="form-hint">{description.length}/255 characters</span>
          {errors.description ? <span className="field-error">{errors.description}</span> : null}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting || filteredCategories.length === 0}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}

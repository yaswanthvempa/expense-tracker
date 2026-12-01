import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { getCategories } from '../services/categoryService';
import { createTransaction } from '../services/transactionService';
import { getErrorMessage } from '../services/api';
import TransactionForm from '../components/TransactionForm';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AddTransactionPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch((err) => setServerError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (payload) => {
    setServerError('');
    setSubmitting(true);
    try {
      await createTransaction(payload);
      showToast('Transaction recorded successfully.');
      navigate('/transactions');
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '660px' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Add Transaction</h1>
          <p className="page-subtitle">Record a new income entry or expense item.</p>
        </div>
      </div>

      <section className="card">
        {loading ? (
          <LoadingSpinner label="Loading categories..." />
        ) : (
          <TransactionForm
            categories={categories}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/transactions')}
            submitLabel="Save Transaction"
            submitting={submitting}
            serverError={serverError}
          />
        )}
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { getCategories } from '../services/categoryService';
import { getTransactionById, updateTransaction } from '../services/transactionService';
import { getErrorMessage } from '../services/api';
import TransactionForm from '../components/TransactionForm';
import LoadingSpinner from '../components/LoadingSpinner';

export default function EditTransactionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [transaction, setTransaction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [cats, tx] = await Promise.all([getCategories(), getTransactionById(id)]);
        if (active) {
          setCategories(cats);
          setTransaction(tx);
        }
      } catch (err) {
        if (active) setLoadError(getErrorMessage(err, 'Unable to load transaction.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (payload) => {
    setServerError('');
    setSubmitting(true);
    try {
      await updateTransaction(id, payload);
      showToast('Transaction updated successfully.');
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
          <h1 className="page-title">Edit Transaction</h1>
          <p className="page-subtitle">Update the details of this recorded transaction.</p>
        </div>
      </div>

      <section className="card">
        {loading ? (
          <LoadingSpinner label="Loading transaction..." />
        ) : loadError ? (
          <div>
            <div className="alert alert-error">{loadError}</div>
            <Link to="/transactions" className="btn btn-secondary">
              Back to Transactions
            </Link>
          </div>
        ) : (
          <TransactionForm
            categories={categories}
            initialValues={transaction}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/transactions')}
            submitLabel="Update Transaction"
            submitting={submitting}
            serverError={serverError}
          />
        )}
      </section>
    </div>
  );
}

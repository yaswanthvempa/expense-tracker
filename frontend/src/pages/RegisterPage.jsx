import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    currency: 'INR',
    password: '',
    confirm_password: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const validate = () => {
    const next = {};
    if (!form.full_name.trim() || form.full_name.trim().length < 2) {
      next.full_name = 'Full name must be at least 2 characters.';
    }
    if (!form.email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!form.password || form.password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    } else if (!/^(?=.*[A-Za-z])(?=.*\d).+$/.test(form.password)) {
      next.password = 'Password must include at least one letter and one number.';
    }
    if (form.confirm_password !== form.password) {
      next.confirm_password = 'Passwords do not match.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await register({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        currency: form.currency,
        password: form.password,
        confirm_password: form.confirm_password,
      });
      showToast('Account created with default categories!');
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Registration failed. Please review your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand-mark">LL</div>
          <h1 className="auth-title">Create your account</h1>
          <p className="auth-subtitle">Start organizing your personal finances with clarity.</p>
        </div>

        {serverError ? <div className="alert alert-error">{serverError}</div> : null}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              placeholder="e.g., Priya Nair"
              className={`form-input ${errors.full_name ? 'has-error' : ''}`}
              value={form.full_name}
              onChange={(e) => updateField('full_name', e.target.value)}
            />
            {errors.full_name ? <span className="field-error">{errors.full_name}</span> : null}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              placeholder="you@example.com"
              className={`form-input ${errors.email ? 'has-error' : ''}`}
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
            />
            {errors.email ? <span className="field-error">{errors.email}</span> : null}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-currency">
              Preferred Currency
            </label>
            <select
              id="reg-currency"
              className="form-select"
              value={form.currency}
              onChange={(e) => updateField('currency', e.target.value)}
            >
              <option value="INR">INR (₹) — Indian Rupee</option>
              <option value="USD">USD ($) — US Dollar</option>
              <option value="EUR">EUR (€) — Euro</option>
              <option value="GBP">GBP (£) — British Pound</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              placeholder="Min 8 chars, letters & numbers"
              className={`form-input ${errors.password ? 'has-error' : ''}`}
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
            />
            {errors.password ? <span className="field-error">{errors.password}</span> : null}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-confirm">
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type="password"
              placeholder="Re-enter your password"
              className={`form-input ${errors.confirm_password ? 'has-error' : ''}`}
              value={form.confirm_password}
              onChange={(e) => updateField('confirm_password', e.target.value)}
            />
            {errors.confirm_password ? (
              <span className="field-error">{errors.confirm_password}</span>
            ) : null}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ margin: '18px 0 0', textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

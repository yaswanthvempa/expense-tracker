import { useEffect, useState } from 'react';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { changePassword, getProfile, updateProfile } from '../services/userService';
import { getErrorMessage } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function ProfilePage() {
  const { updateUserState } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [profileForm, setProfileForm] = useState({
    full_name: '',
    email: '',
    currency: 'INR',
    monthly_income_goal: '0',
  });
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_new_password: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const user = await getProfile();
        if (active) {
          setProfileForm({
            full_name: user.full_name || '',
            email: user.email || '',
            currency: user.currency || 'INR',
            monthly_income_goal: String(user.monthly_income_goal ?? 0),
          });
        }
      } catch (err) {
        if (active) setProfileError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError('');

    if (!profileForm.full_name.trim() || profileForm.full_name.trim().length < 2) {
      setProfileError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.email.trim())) {
      setProfileError('Please provide a valid email address.');
      return;
    }
    if (Number(profileForm.monthly_income_goal) < 0) {
      setProfileError('Monthly income goal cannot be negative.');
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await updateProfile({
        full_name: profileForm.full_name.trim(),
        email: profileForm.email.trim(),
        currency: profileForm.currency,
        monthly_income_goal: Number(profileForm.monthly_income_goal) || 0,
      });
      updateUserState(updated);
      showToast('Profile settings saved.');
    } catch (err) {
      setProfileError(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (!passwordForm.current_password) {
      setPasswordError('Enter your current password.');
      return;
    }
    if (
      passwordForm.new_password.length < 8 ||
      !/^(?=.*[A-Za-z])(?=.*\d).+$/.test(passwordForm.new_password)
    ) {
      setPasswordError('New password must be at least 8 characters and include a letter and number.');
      return;
    }
    if (passwordForm.new_password !== passwordForm.confirm_new_password) {
      setPasswordError('New password confirmation does not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword(passwordForm);
      setPasswordForm({ current_password: '', new_password: '', confirm_new_password: '' });
      showToast('Password changed successfully.');
    } catch (err) {
      setPasswordError(getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading profile settings..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile &amp; Settings</h1>
          <p className="page-subtitle">Manage your account information, currency preference, and password.</p>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Personal Details</h2>
              <p className="card-subtitle">Displayed across your dashboard and exports.</p>
            </div>
          </div>

          {profileError ? <div className="alert alert-error">{profileError}</div> : null}

          <form onSubmit={handleProfileSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="prof-name">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                className="form-input"
                value={profileForm.full_name}
                onChange={(e) => setProfileForm((p) => ({ ...p, full_name: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prof-email">
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                className="form-input"
                value={profileForm.email}
                onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="prof-currency">
                  Currency
                </label>
                <select
                  id="prof-currency"
                  className="form-select"
                  value={profileForm.currency}
                  onChange={(e) => setProfileForm((p) => ({ ...p, currency: e.target.value }))}
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-goal">
                  Monthly Income Goal
                </label>
                <input
                  id="prof-goal"
                  type="number"
                  min="0"
                  step="100"
                  className="form-input tabular-nums"
                  value={profileForm.monthly_income_goal}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, monthly_income_goal: e.target.value }))
                  }
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
              <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Security &amp; Password</h2>
              <p className="card-subtitle">Update your password regularly to keep your account safe.</p>
            </div>
          </div>

          {passwordError ? <div className="alert alert-error">{passwordError}</div> : null}

          <form onSubmit={handlePasswordSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="curr-pass">
                Current Password
              </label>
              <input
                id="curr-pass"
                type="password"
                className="form-input"
                value={passwordForm.current_password}
                onChange={(e) =>
                  setPasswordForm((p) => ({ ...p, current_password: e.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="new-pass">
                New Password
              </label>
              <input
                id="new-pass"
                type="password"
                placeholder="Min 8 characters, letters & numbers"
                className="form-input"
                value={passwordForm.new_password}
                onChange={(e) => setPasswordForm((p) => ({ ...p, new_password: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirm-new-pass">
                Confirm New Password
              </label>
              <input
                id="confirm-new-pass"
                type="password"
                className="form-input"
                value={passwordForm.confirm_new_password}
                onChange={(e) =>
                  setPasswordForm((p) => ({ ...p, confirm_new_password: e.target.value }))
                }
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
              <button type="submit" className="btn btn-secondary" disabled={savingPassword}>
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

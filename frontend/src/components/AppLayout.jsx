import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/transactions', label: 'Transactions', end: true },
  { to: '/transactions/new', label: 'Add Transaction', end: true },
  { to: '/categories', label: 'Categories', end: true },
  { to: '/budgets', label: 'Budgets', end: true },
  { to: '/reports', label: 'Reports & Analytics', end: true },
  { to: '/profile', label: 'Profile & Settings', end: true },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />

      <aside className={`sidebar ${drawerOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div>
          <div className="brand">
            <div className="brand-mark">LL</div>
            <div>
              <div className="brand-name">LedgerLeaf</div>
              <span className="brand-sub">Personal Finance</span>
            </div>
          </div>

          <nav className="nav-list">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="user-chip-name">{user?.full_name}</div>
            <div className="user-chip-email">{user?.email}</div>
          </div>
          <button type="button" className="btn btn-secondary btn-block btn-sm" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="mobile-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
            >
              Menu
            </button>
            <strong style={{ fontSize: '15px' }}>LedgerLeaf</strong>
          </div>
          <NavLink to="/transactions/new" className="btn btn-primary btn-sm">
            + Add
          </NavLink>
        </header>

        <main className="page-container">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

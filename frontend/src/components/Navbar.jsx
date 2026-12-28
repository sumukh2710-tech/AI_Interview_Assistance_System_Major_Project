import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="site-navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand-link">
          <BrandLogo size={34} />
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Home
          </NavLink>
          <a href="/#features" className="nav-link">
            Features
          </a>
          <NavLink to="/demo" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            View Demo
          </NavLink>
          <NavLink to="/pricing" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Pricing
          </NavLink>
          {isAuthenticated && (
            <NavLink
              to="/dashboard"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              Dashboard
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {!isAuthenticated ? (
            <>
              <Link to="/login" className="nav-link" style={{ fontWeight: 600 }}>
                Login
              </Link>
              <Link to="/signup" className="btn btn-purple-sm">
                Sign Up
              </Link>
            </>
          ) : (
            <>
              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="nav-user-pill"
                title={user?.email}
              >
                <span className="nav-avatar">
                  {isAdmin ? <ShieldCheck size={14} /> : initials}
                </span>
                <span>{user?.fullName?.split(' ')[0] || 'Candidate'}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-glass"
                style={{ padding: '7px 12px', fontSize: '0.82rem' }}
                title="Logout"
              >
                <LogOut size={15} />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

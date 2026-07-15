import React, { useState, useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

const Navbar: React.FC = () => {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const displayName = user?.user_metadata?.display_name || user?.user_metadata?.full_name || '';
  const initials = displayName
    ? displayName.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
    : user?.email?.[0]?.toUpperCase() || '?';

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <div className="brand-icon">✓</div>
        <span>DailyDo</span>
      </div>

      <div className="nav-links">
        <NavLink to="/daily" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          Today
        </NavLink>
        <NavLink to="/calendar" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          Calendar
        </NavLink>
        <NavLink to="/summary" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          Summary
        </NavLink>
      </div>

      <div className="navbar-actions">
        <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme" aria-label="Toggle dark mode">
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        <div className="user-menu" ref={dropRef}>
          <div
            className="user-avatar"
            onClick={() => setDropdownOpen((v) => !v)}
            role="button"
            aria-label="User menu"
            aria-expanded={dropdownOpen}
          >
            {user?.user_metadata?.avatar_url ? (
              <img src={user.user_metadata.avatar_url} alt={displayName || 'avatar'} referrerPolicy="no-referrer" />
            ) : (
              initials
            )}
          </div>

          {dropdownOpen && (
            <div className="user-dropdown" role="menu">
              <div className="user-dropdown-header">
                <div className="user-name">{displayName || 'User'}</div>
                <div className="user-email">{user?.email}</div>
              </div>
              <button
                className="user-dropdown-item danger"
                role="menuitem"
                onClick={() => { signOut(); setDropdownOpen(false); }}
              >
                🚪 Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

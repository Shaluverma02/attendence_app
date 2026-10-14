import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiMenu, FiLogOut, FiBookOpen } from 'react-icons/fi';

const Sidebar = ({ title, subtitle, user, navItems, onLogout }) => {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  return (
    <>
      {/* Mobile Overlay */}
      <div className={`sidebar-overlay ${open ? 'open' : ''}`} onClick={() => setOpen(false)} />

      {/* Mobile Top Bar */}
      <div style={{
        display: 'none',
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 98,
        background: 'white', padding: '12px 16px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        alignItems: 'center', gap: 12
      }} className="mobile-topbar">
        <button className="hamburger" aria-label="Open navigation" aria-expanded={open} onClick={() => setOpen(value => !value)}><FiMenu /></button>
        <span style={{ fontWeight: 700, fontSize: 16 }}>{title}</span>
      </div>

      {/* Sidebar */}
      <div className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo"><FiBookOpen /></div>
          <div>
            <div className="sidebar-title">{title}</div>
            <div className="sidebar-subtitle">{subtitle}</div>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-avatar">
            {user?.profileImage
              ? <img src={`http://localhost:5000${user.profileImage}`} alt="" />
              : user?.name?.[0]?.toUpperCase() || '?'
            }
          </div>
          <div style={{ overflow: 'hidden' }}>
            <div className="sidebar-user-name">{user?.name}</div>
            <div className="sidebar-user-role">{user?.email}</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={location.pathname === item.path ? 'active' : ''}
              aria-current={location.pathname === item.path ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              <span>{item.icon}</span> {item.label}
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="btn-logout" onClick={onLogout}>
            <FiLogOut /> Logout
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;

"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Sidebar({ items, user, onTabChange, activeTab }) {
  const pathname = usePathname();

  return (
    <aside className="dashboard-sidebar">
      <div className="sidebar-brand">
        <img src="/images/logoD.png" alt="Logo" />
        <div className="brand-text">
          <h3>My Business</h3>
          <span>Nepal</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {items.map((item) => (
          <button
            key={item.key}
            className={`sidebar-link ${activeTab === item.key ? 'active' : ''}`}
            onClick={() => onTabChange(item.key)}
          >
            <i className={`fas ${item.icon}`}></i>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-mini-profile">
          <div className="avatar">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div className="info">
            <p className="name">{user?.name || 'Loading...'}</p>
            <p className="role">{user?.role?.toUpperCase()}</p>
          </div>
        </div>
        <button 
          className="logout-btn"
          onClick={() => {
            localStorage.removeItem('token');
            window.location.href = '/';
          }}
        >
          <i className="fas fa-sign-out-alt"></i>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

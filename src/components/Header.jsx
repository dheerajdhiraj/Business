"use client";
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';

export default function Header() {
  const { user, logout, loading } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifyDropdown, setShowNotifyDropdown] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const notifyRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    } else {
      setNotifications([]);
    }
  }, [user]);

  useEffect(() => {
    const updateCart = () => {
      try {
        const cart = JSON.parse(localStorage.getItem('cart')) || [];
        setCartCount(cart.reduce((a, i) => a + parseInt(i.quantity || 0), 0));
      } catch { setCartCount(0); }
    };
    updateCart();
    window.addEventListener('storage', updateCart);
    const t = setInterval(updateCart, 2000);
    return () => { window.removeEventListener('storage', updateCart); clearInterval(t); };
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (notifyRef.current && !notifyRef.current.contains(e.target)) setShowNotifyDropdown(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setIsMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // Fetch notifications using cookie session (no token in header needed)
  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications', { credentials: 'same-origin' });
      if (res.ok) setNotifications(await res.json());
    } catch (e) {}
  };

  const markAsRead = async (id) => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ id }),
      });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (e) {}
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const close = () => setIsMenuOpen(false);

  const dashboardLink = user?.role === 'wholesaler'
    ? '/wholesaler-dashboard'
    : user?.role === 'retailer'
    ? '/retailer-orders'
    : user?.role === 'delivery'
    ? '/delivery-dashboard'
    : '/';

  return (
    <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
      {/* Logo */}
      <div className="logo">
        <Link href="/" onClick={close} style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <img src="/images/logoD.png" alt="Logo" style={{ height: '38px', width: 'auto', borderRadius: '8px' }} />
          <h1 style={{ margin: 0 }}>My <span>Business</span></h1>
        </Link>
      </div>

      {/* Nav Links */}
      <div className={`nav-links ${isMenuOpen ? 'active' : ''}`}>
        <ul>
          <li><Link href="/" onClick={close}>Home</Link></li>
          <li><Link href="/retailer-products" onClick={close}>Shop</Link></li>

          {!user && !loading && (
            <>
              <li className="dropdown">
                <Link href="#">
                  Wholesalers <i className="fas fa-chevron-down" style={{ fontSize: '0.7rem' }}></i>
                </Link>
                <div className="dropdown-content">
                  <Link href="/wholesaler-login" onClick={close}>
                    <i className="fas fa-sign-in-alt" style={{ marginRight: '8px', color: 'var(--primary)' }}></i>Wholesaler Login
                  </Link>
                </div>
              </li>
              <li><Link href="/delivery-signup" onClick={close}>Delivery Partners</Link></li>
            </>
          )}

          {user && (
            <>
              <li><Link href={dashboardLink} onClick={close}>
                <i className="fas fa-tachometer-alt" style={{ marginRight: '6px' }}></i>Dashboard
              </Link></li>

              {/* Notifications */}
              <li style={{ position: 'relative' }} ref={notifyRef}>
                <button
                  onClick={() => setShowNotifyDropdown(!showNotifyDropdown)}
                  style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.8)', cursor: 'pointer', padding: '0.5rem 0.75rem', borderRadius: '8px', position: 'relative', transition: 'all 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}
                >
                  <i className="fas fa-bell" style={{ fontSize: '1.1rem' }}></i>
                  {unreadCount > 0 && (
                    <span style={{
                      position: 'absolute', top: '4px', right: '4px',
                      background: 'var(--primary)', color: 'white',
                      borderRadius: '50%', width: '18px', height: '18px',
                      fontSize: '0.7rem', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: '700'
                    }}>{unreadCount}</span>
                  )}
                </button>

                {showNotifyDropdown && (
                  <div style={{
                    position: 'absolute', top: 'calc(100% + 8px)', right: '0',
                    background: 'white', minWidth: '300px', maxHeight: '380px',
                    overflowY: 'auto', borderRadius: '16px', boxShadow: 'var(--shadow-xl)',
                    zIndex: 1001, border: '1px solid var(--border)',
                  }}>
                    <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h4 style={{ margin: 0, font: '600 1rem Inter', color: 'var(--dark)' }}>Notifications</h4>
                      {unreadCount > 0 && <span style={{ fontSize: '0.75rem', background: '#fee2e2', color: '#991b1b', padding: '2px 8px', borderRadius: '50px', fontWeight: '600' }}>{unreadCount} new</span>}
                    </div>
                    {notifications.length === 0 ? (
                      <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                        <i className="fas fa-bell-slash" style={{ fontSize: '1.5rem', marginBottom: '0.5rem', display: 'block' }}></i>
                        No notifications yet
                      </div>
                    ) : notifications.map(n => (
                      <div key={n.id} onClick={() => markAsRead(n.id)} style={{
                        padding: '0.75rem 1.25rem', cursor: 'pointer',
                        background: n.is_read ? 'white' : '#f8f9ff',
                        borderLeft: n.is_read ? '3px solid transparent' : '3px solid var(--primary)',
                        borderBottom: '1px solid var(--border)', transition: 'background 0.2s',
                      }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f8f9ff'}
                        onMouseLeave={e => e.currentTarget.style.background = n.is_read ? 'white' : '#f8f9ff'}
                      >
                        <p style={{ margin: 0, fontWeight: '600', fontSize: '0.875rem', color: 'var(--dark)' }}>{n.title}</p>
                        <p style={{ margin: '2px 0 4px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{n.body}</p>
                        <p style={{ margin: 0, fontSize: '0.7rem', color: '#aaa' }}>{new Date(n.created_at).toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            </>
          )}

          {/* Cart — always visible */}
          <li>
            <Link href="/cart" onClick={close} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', padding: '0.5rem 0.75rem', color: 'rgba(255,255,255,0.8)', borderRadius: '8px' }}>
              <i className="fas fa-shopping-cart" style={{ fontSize: '1.1rem' }}></i>
              {cartCount > 0 && (
                <span style={{
                  position: 'absolute', top: '2px', right: '2px',
                  background: 'var(--primary)', color: 'white',
                  borderRadius: '50%', width: '18px', height: '18px',
                  fontSize: '0.7rem', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700'
                }}>{cartCount}</span>
              )}
            </Link>
          </li>

          {!user && !loading && (
            <li>
              <Link href="/retailer-login" className="cta-primary" onClick={close} style={{ padding: '0.6rem 1.25rem', marginLeft: '0.5rem' }}>
                <i className="fas fa-sign-in-alt"></i> Sign In
              </Link>
            </li>
          )}

          {user && (
            <li>
              <button
                onClick={() => { logout(); close(); }}
                className="cta-secondary"
                style={{ padding: '0.5rem 1rem', marginLeft: '0.5rem', fontSize: '0.875rem' }}
              >
                <i className="fas fa-sign-out-alt"></i> Logout
              </button>
            </li>
          )}
        </ul>
      </div>

      {/* Hamburger */}
      <div
        className={`hamburger ${isMenuOpen ? 'open' : ''}`}
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        aria-label="Toggle menu"
      >
        <div className="bar"></div>
        <div className="bar"></div>
        <div className="bar"></div>
      </div>

      {isMenuOpen && (
        <div onClick={close} style={{ position: 'fixed', inset: 0, zIndex: 998, background: 'transparent' }} />
      )}
    </nav>
  );
}

"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function RetailerLogin() {
  const [view, setView] = useState('login'); // 'login' | 'register'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const getCoords = () => new Promise(resolve => {
    if (!navigator.geolocation) return resolve({ lat: null, lng: null });
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve({ lat: null, lng: null })
    );
  });

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    const f = e.target;
    if (f.password.value !== f.confirmPassword.value) {
      setError('Passwords do not match.'); setLoading(false); return;
    }
    const coords = await getCoords();
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: f.shopName.value, email: f.email.value, password: f.password.value, role: 'retailer', phone: '9800000000', address: 'Nepal', latitude: coords.lat, longitude: coords.lng }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push('/retailer-products');
      } else { setError(data.msg || 'Registration failed'); }
    } catch { setError('Server error. Try again.'); }
    finally { setLoading(false); }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    const f = e.target;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: f.email.value, password: f.password.value }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push('/retailer-products');
      } else { setError(data.msg || 'Login failed'); }
    } catch { setError('Server error. Try again.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <img src="/images/logoD.png" alt="Logo" />
          <h3>My Business-Nepal</h3>
          <p>Retailer Portal</p>
        </div>

        <div className="auth-tabs">
          <button className={`auth-tab ${view === 'login' ? 'active' : ''}`} onClick={() => { setView('login'); setError(''); }}>
            <i className="fas fa-sign-in-alt" style={{ marginRight: '6px' }}></i>Login
          </button>
          <button className={`auth-tab ${view === 'register' ? 'active' : ''}`} onClick={() => { setView('register'); setError(''); }}>
            <i className="fas fa-user-plus" style={{ marginRight: '6px' }}></i>Register
          </button>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem', color: '#991b1b', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <i className="fas fa-exclamation-circle"></i> {error}
          </div>
        )}

        {view === 'login' ? (
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label htmlFor="email"><i className="fas fa-envelope" style={{ marginRight: '6px', color: 'var(--text-muted)' }}></i>Email Address</label>
              <input type="email" id="email" name="email" placeholder="your@email.com" required />
            </div>
            <div className="form-group">
              <label htmlFor="password"><i className="fas fa-lock" style={{ marginRight: '6px', color: 'var(--text-muted)' }}></i>Password</label>
              <input type="password" id="password" name="password" placeholder="Your password" required />
            </div>
            <button type="submit" className="cta-primary form-submit-btn" disabled={loading}>
              {loading ? <><i className="fas fa-spinner fa-spin"></i> Logging in...</> : <><i className="fas fa-sign-in-alt"></i> Login to Shop</>}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister}>
            <div className="form-group">
              <label htmlFor="shopName"><i className="fas fa-store" style={{ marginRight: '6px', color: 'var(--text-muted)' }}></i>Shop Name</label>
              <input type="text" id="shopName" name="shopName" placeholder="Your retail shop name" required />
            </div>
            <div className="form-group">
              <label htmlFor="email"><i className="fas fa-envelope" style={{ marginRight: '6px', color: 'var(--text-muted)' }}></i>Email Address</label>
              <input type="email" id="email" name="email" placeholder="your@email.com" required />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input type="password" id="password" name="password" placeholder="Min. 6 chars" required />
              </div>
              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm</label>
                <input type="password" id="confirmPassword" name="confirmPassword" placeholder="Repeat password" required />
              </div>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'var(--light-bg)', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem' }}>
              <i className="fas fa-map-marker-alt" style={{ color: 'var(--primary)', marginRight: '6px' }}></i>
              We&apos;ll request your location to enable delivery tracking.
            </p>
            <button type="submit" className="cta-primary form-submit-btn" disabled={loading}>
              {loading ? <><i className="fas fa-spinner fa-spin"></i> Registering...</> : <><i className="fas fa-user-plus"></i> Create Retailer Account</>}
            </button>
          </form>
        )}

        <div className="social-login-section">
          <div className="auth-divider">or continue with</div>
          <div className="social-btns-grid">
            <button className="social-btn facebook" onClick={() => {}}>
              <i className="fab fa-facebook-f"></i> Facebook
            </button>
            <button className="social-btn google" onClick={() => {}}>
              <i className="fab fa-google"></i> Google
            </button>
          </div>
        </div>

        <div className="auth-divider">or explore</div>
        <Link href="/retailer-products" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: 'var(--text-muted)', fontWeight: '500', fontSize: '0.9rem' }}>
          <i className="fas fa-eye"></i> Browse Products as Guest
        </Link>
      </div>
    </div>
  );
}

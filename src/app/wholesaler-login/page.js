"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function WholesalerLogin() {
  const [view, setView] = useState('login');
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

  const handleLogin = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    const f = e.target;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: f.email.value, password: f.password.value }),
      });
      const data = await res.json();
      if (res.ok) { router.push('/wholesaler-dashboard'); }
      else setError(data.msg || 'Login failed');
    } catch { setError('Server error. Try again.'); }
    finally { setLoading(false); }
  };

  const handleRegister = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    const f = e.target;
    if (f.password.value !== f.confirmPassword.value) {
      setError('Passwords do not match.'); setLoading(false); return;
    }
    const coords = await getCoords();
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: f.shopName.value, email: f.email.value, password: f.password.value, role: 'wholesaler', phone: f.phone.value, address: f.address.value, latitude: coords.lat, longitude: coords.lng }),
      });
      const data = await res.json();
      if (res.ok) { router.push('/wholesaler-dashboard'); }
      else setError(data.msg || 'Registration failed');
    } catch { setError('Server error. Try again.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="auth-page" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)' }}>
      <div className="auth-card">
        <div className="auth-logo">
          <img src="/images/logoD.png" alt="Logo" style={{ height: '56px', marginBottom: '1rem', borderRadius: '12px' }} />
          <h3>Wholesaler Portal</h3>
          <p>My Business-Nepal — Vendor Platform</p>
        </div>

        <div className="auth-tabs">
          <button className={`auth-tab ${view === 'login' ? 'active' : ''}`} onClick={() => { setView('login'); setError(''); }}>
            Login
          </button>
          <button className={`auth-tab ${view === 'register' ? 'active' : ''}`} onClick={() => { setView('register'); setError(''); }}>
            Register
          </button>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem', color: '#991b1b', fontSize: '0.875rem' }}>
            <i className="fas fa-exclamation-circle" style={{ marginRight: '8px' }}></i>{error}
          </div>
        )}

        {view === 'login' ? (
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" name="email" placeholder="business@email.com" required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" name="password" placeholder="Your password" required />
            </div>
            <button type="submit" className="cta-primary form-submit-btn" disabled={loading}
              style={{ background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)', boxShadow: '0 4px 15px rgba(59,130,246,0.4)' }}>
              {loading ? <><i className="fas fa-spinner fa-spin"></i> Logging in...</> : <><i className="fas fa-sign-in-alt"></i> Login to Dashboard</>}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister}>
            <div className="form-group">
              <label>Business / Shop Name</label>
              <input type="text" name="shopName" placeholder="Your wholesale shop name" required />
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" name="email" placeholder="business@email.com" required />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Password</label>
                <input type="password" name="password" placeholder="Min. 8 chars, 1 number, 1 symbol" required />
              </div>
              <div className="form-group">
                <label>Confirm</label>
                <input type="password" name="confirmPassword" placeholder="Repeat" required />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Phone Number *</label>
                <input type="tel" name="phone" placeholder="9800000000" required />
              </div>
              <div className="form-group">
                <label>Business Address *</label>
                <input type="text" name="address" placeholder="Kathmandu, Nepal" required />
              </div>
            </div>
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '0.75rem', marginBottom: '1rem', fontSize: '0.8rem', color: '#1e40af' }}>
              <i className="fas fa-info-circle" style={{ marginRight: '6px' }}></i>
              Your shop will be verified before going live on the marketplace.
            </div>
            <button type="submit" className="cta-primary form-submit-btn" disabled={loading}
              style={{ background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)', boxShadow: '0 4px 15px rgba(59,130,246,0.4)' }}>
              {loading ? <><i className="fas fa-spinner fa-spin"></i> Registering...</> : <><i className="fas fa-warehouse"></i> Register Business</>}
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
      </div>
    </div>
  );
}

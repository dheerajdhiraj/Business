"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function DeliveryLogin() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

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
      if (res.ok) {
        window.location.href = '/delivery-dashboard';
      } else { setError(data.msg || 'Login failed'); }
    } catch { setError('Server error. Try again.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="auth-page" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #064e3b 100%)' }}>
      <div className="auth-card">
        <div className="auth-logo">
          <div style={{ width: '64px', height: '64px', background: 'linear-gradient(135deg, #10b981, #059669)', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
            <i className="fas fa-motorcycle" style={{ color: 'white', fontSize: '1.8rem' }}></i>
          </div>
          <h3>Delivery Partner Login</h3>
          <p>My Business-Nepal Fleet</p>
        </div>

        {error && (
          <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem', color: '#991b1b', fontSize: '0.875rem' }}>
            <i className="fas fa-exclamation-circle" style={{ marginRight: '8px' }}></i>{error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label><i className="fas fa-envelope" style={{ marginRight: '6px', color: 'var(--text-muted)' }}></i>Email Address</label>
            <input type="email" name="email" placeholder="partner@email.com" required />
          </div>
          <div className="form-group">
            <label><i className="fas fa-lock" style={{ marginRight: '6px', color: 'var(--text-muted)' }}></i>Password</label>
            <input type="password" name="password" placeholder="Your password" required />
          </div>
          <button type="submit" className="cta-primary form-submit-btn" disabled={loading}
            style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 15px rgba(16,185,129,0.4)' }}>
            {loading
              ? <><i className="fas fa-spinner fa-spin"></i> Signing in...</>
              : <><i className="fas fa-sign-in-alt"></i> Go Online</>}
          </button>
        </form>

        <div className="auth-divider">don't have an account?</div>
        <Link href="/delivery-signup" className="cta-secondary" style={{ width: '100%', justifyContent: 'center', borderColor: '#10b981', color: '#10b981' }}>
          <i className="fas fa-user-plus"></i> Register as Delivery Partner
        </Link>

        {/* Perks */}
        <div style={{ marginTop: '2rem', padding: '1.25rem', background: 'rgba(16,185,129,0.06)', borderRadius: '12px', border: '1px solid rgba(16,185,129,0.15)' }}>
          <p style={{ fontSize: '0.8rem', fontWeight: '700', color: '#065f46', marginBottom: '0.75rem' }}>Why join our fleet?</p>
          {['Earn 10% commission per delivery', 'Live GPS navigation on every order', 'Instant wallet payments'].map((p, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#047857', marginBottom: '4px' }}>
              <i className="fas fa-check-circle"></i>{p}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

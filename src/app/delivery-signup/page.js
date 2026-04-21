"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function DeliverySignup() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1); // multi-step form
  const [formData, setFormData] = useState({});
  const router = useRouter();

  const getCoords = () => new Promise(resolve => {
    if (!navigator.geolocation) return resolve({ lat: null, lng: null });
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve({ lat: null, lng: null })
    );
  });

  const handleStep1 = (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.password.value !== f.confirmPassword.value) { setError('Passwords do not match'); return; }
    setFormData({ name: f.fullname.value, email: f.email.value, password: f.password.value });
    setError('');
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    const f = e.target;
    const coords = await getCoords();
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          phone: f.phone.value,
          address: f.address.value,
          role: 'delivery',
          latitude: coords.lat,
          longitude: coords.lng,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        window.location.href = '/delivery-dashboard';
      } else { setError(data.msg || 'Registration failed'); }
    } catch { setError('Server error. Try again.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="auth-page" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #064e3b 100%)' }}>
      <div className="auth-card" style={{ maxWidth: '520px' }}>
        {/* Header */}
        <div className="auth-logo">
          <div style={{ width: '64px', height: '64px', background: 'linear-gradient(135deg, #10b981, #059669)', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
            <i className="fas fa-motorcycle" style={{ color: 'white', fontSize: '1.8rem' }}></i>
          </div>
          <h3>Join Our Delivery Fleet</h3>
          <p>Start earning today — registration is free</p>
        </div>

        {/* Step Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0', marginBottom: '2rem' }}>
          {[1, 2].map((s, i) => (
            <div key={s} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
              <div style={{
                width: '36px', height: '36px', borderRadius: '50%', flexShrink: 0,
                background: step >= s ? 'linear-gradient(135deg, #10b981, #059669)' : 'var(--border)',
                color: step >= s ? 'white' : 'var(--text-muted)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: '700', fontSize: '0.9rem', transition: 'all 0.3s',
              }}>{step > s ? <i className="fas fa-check"></i> : s}</div>
              <div style={{ fontSize: '0.75rem', color: step >= s ? '#065f46' : 'var(--text-muted)', marginLeft: '8px', fontWeight: '600' }}>
                {s === 1 ? 'Account Info' : 'Personal Details'}
              </div>
              {i < 1 && <div style={{ flex: 1, height: '2px', background: step > 1 ? '#10b981' : 'var(--border)', margin: '0 1rem', borderRadius: '2px', transition: 'all 0.3s' }}></div>}
            </div>
          ))}
        </div>

        {error && (
          <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem', color: '#991b1b', fontSize: '0.875rem' }}>
            <i className="fas fa-exclamation-circle" style={{ marginRight: '8px' }}></i>{error}
          </div>
        )}

        {/* Step 1 */}
        {step === 1 && (
          <form onSubmit={handleStep1}>
            <div className="form-group">
              <label>Full Name *</label>
              <input type="text" name="fullname" placeholder="Your full legal name" required />
            </div>
            <div className="form-group">
              <label>Email Address *</label>
              <input type="email" name="email" placeholder="partner@email.com" required />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Password *</label>
                <input type="password" name="password" placeholder="Min. 6 chars" required />
              </div>
              <div className="form-group">
                <label>Confirm *</label>
                <input type="password" name="confirmPassword" placeholder="Repeat" required />
              </div>
            </div>
            <button type="submit" className="cta-primary form-submit-btn"
              style={{ background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 15px rgba(16,185,129,0.35)' }}>
              Next Step <i className="fas fa-arrow-right"></i>
            </button>
          </form>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Phone Number *</label>
              <input type="tel" name="phone" placeholder="+977-9800000000" required />
            </div>
            <div className="form-group">
              <label>Current Address</label>
              <input type="text" name="address" placeholder="Your area / district" />
            </div>
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '1rem', marginBottom: '1.25rem' }}>
              <p style={{ fontSize: '0.8rem', color: '#065f46', fontWeight: '600', marginBottom: '0.5rem' }}>
                <i className="fas fa-map-marker-alt" style={{ marginRight: '6px' }}></i>Location Access
              </p>
              <p style={{ fontSize: '0.75rem', color: '#047857', margin: 0 }}>
                We&apos;ll request your GPS location to match you with nearby orders. Make sure to allow location access.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="button" onClick={() => setStep(1)} className="cta-secondary" style={{ flex: 1 }}>
                <i className="fas fa-arrow-left"></i> Back
              </button>
              <button type="submit" className="cta-primary" style={{ flex: 2, background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 15px rgba(16,185,129,0.35)' }} disabled={loading}>
                {loading ? <><i className="fas fa-spinner fa-spin"></i> Registering...</> : <><i className="fas fa-motorcycle"></i> Complete Registration</>}
              </button>
            </div>
          </form>
        )}

        <div className="auth-switch" style={{ marginTop: '1.5rem' }}>
          Already a partner? <Link href="/delivery-login" style={{ color: '#10b981', fontWeight: '600' }}>Sign in here</Link>
        </div>
      </div>
    </div>
  );
}

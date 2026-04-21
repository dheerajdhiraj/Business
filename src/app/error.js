"use client";
import { useEffect } from 'react';

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 80px)', backgroundColor: 'var(--light-bg)' }}>
      <div style={{ textAlign: 'center', background: 'white', padding: '3rem', borderRadius: '24px', boxShadow: 'var(--shadow-md)', maxWidth: '400px', margin: '0 1rem' }}>
        <i className="fas fa-exclamation-triangle" style={{ fontSize: '4rem', color: 'var(--danger)', marginBottom: '1.5rem', display: 'block' }}></i>
        <h2 style={{ fontSize: '1.5rem', color: 'var(--dark)', marginBottom: '0.5rem' }}>Something went wrong!</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.95rem' }}>
          We encountered an unexpected error while processing your request. Our team has been notified.
        </p>
        <button
          onClick={() => reset()}
          className="cta-primary"
          style={{ width: '100%', display: 'block' }}
        >
          <i className="fas fa-redo"></i> Try again
        </button>
      </div>
    </div>
  );
}

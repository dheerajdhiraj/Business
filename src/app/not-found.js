import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 80px)', backgroundColor: 'var(--light-bg)' }}>
      <div style={{ textAlign: 'center', background: 'white', padding: '4rem 2rem', borderRadius: '24px', boxShadow: 'var(--shadow-md)', maxWidth: '500px', margin: '0 1rem' }}>
        <i className="fas fa-search-minus" style={{ fontSize: '4rem', color: 'var(--primary)', marginBottom: '1.5rem', display: 'block' }}></i>
        <h2 style={{ fontSize: '2rem', color: 'var(--dark)', marginBottom: '0.5rem', fontWeight: '800', letterSpacing: '-1px' }}>Page Not Found</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2.5rem', fontSize: '1rem', lineHeight: '1.6' }}>
          We couldn&apos;t find the page you were looking for. It might have been moved or doesn&apos;t exist.
        </p>
        <Link href="/" className="cta-primary" style={{ padding: '0.85rem 2rem' }}>
          <i className="fas fa-home"></i> Return to Homepage
        </Link>
      </div>
    </div>
  );
}

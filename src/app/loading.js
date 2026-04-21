export default function Loading() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 80px)' }}>
      <div style={{ textAlign: 'center' }}>
        <i className="fas fa-circle-notch fa-spin" style={{ fontSize: '3rem', color: 'var(--primary)', marginBottom: '1rem', display: 'block' }}></i>
        <p style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Loading content...</p>
      </div>
    </div>
  );
}

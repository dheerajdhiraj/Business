"use client";
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import { useToast } from '@/components/Toast';

export default function RetailerOrders() {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('orders');
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const mapRef = useRef(null);
  const markerGroupRef = useRef(null);
  const routeLineRef = useRef(null);
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    const init = async () => {
      const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
      if (!res.ok) { router.push('/retailer-login'); return; }
      const userData = await res.json();
      if (userData.role !== 'retailer') { router.push('/'); return; }
      setUser(userData);
      await loadOrders();
      setLoading(false);
    };
    init();
  }, [router]);

  // Poll for delivery tracking updates
  useEffect(() => {
    if (!trackingOrder || trackingOrder.status !== 'accepted') return;
    const interval = setInterval(async () => {
      const res = await fetch('/api/orders', { credentials: 'same-origin' });
      if (res.ok) {
        const all = await res.json();
        const updated = all.find(o => o.id === trackingOrder.id);
        if (updated) { setTrackingOrder(updated); updateMarkers(updated); }
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [trackingOrder]);

  const loadOrders = async () => {
    const res = await fetch('/api/orders', { credentials: 'same-origin' });
    if (res.ok) setOrders(await res.json());
  };

  const initMap = (order) => {
    if (!window.L) return;
    const center = order.wholesaler?.latitude ? [order.wholesaler.latitude, order.wholesaler.longitude] : [27.7172, 85.3240];
    if (!mapRef.current) {
      mapRef.current = window.L.map('tracking-map').setView(center, 13);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors' }).addTo(mapRef.current);
    }
    updateMarkers(order);
  };

  const updateMarkers = (order) => {
    if (!window.L || !mapRef.current) return;
    if (!markerGroupRef.current) markerGroupRef.current = window.L.layerGroup().addTo(mapRef.current);
    markerGroupRef.current.clearLayers();
    if (routeLineRef.current) { mapRef.current.removeLayer(routeLineRef.current); routeLineRef.current = null; }

    const makeIcon = (color) => window.L.divIcon({
      className: '',
      html: `<div style="width:32px;height:32px;background:${color};border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;color:white;font-size:14px;"></div>`,
      iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -16],
    });

    const points = [];
    if (order.wholesaler?.latitude) { window.L.marker([order.wholesaler.latitude, order.wholesaler.longitude], { icon: makeIcon('#3b82f6') }).bindPopup(`<b>📦 Pickup</b><br>${order.wholesaler.name}`).addTo(markerGroupRef.current); points.push([order.wholesaler.latitude, order.wholesaler.longitude]); }
    if (order.retailer?.latitude) { window.L.marker([order.retailer.latitude, order.retailer.longitude], { icon: makeIcon('#e63946') }).bindPopup(`<b>🏪 Delivery (You)</b><br>${order.retailer.name}`).addTo(markerGroupRef.current); points.push([order.retailer.latitude, order.retailer.longitude]); }
    if (order.delivery_person?.latitude) { window.L.marker([order.delivery_person.latitude, order.delivery_person.longitude], { icon: makeIcon('#10b981') }).bindPopup(`<b>🏍️ Driver</b><br>${order.delivery_person.name}`).addTo(markerGroupRef.current); points.push([order.delivery_person.latitude, order.delivery_person.longitude]); }
    if (points.length >= 2) { routeLineRef.current = window.L.polyline(points, { color: '#e63946', weight: 3, dashArray: '6 6', opacity: 0.8 }).addTo(mapRef.current); mapRef.current.fitBounds(routeLineRef.current.getBounds(), { padding: [50, 50] }); }
  };

  const openTracking = (order) => {
    setTrackingOrder(order);
    setActiveTab('track');
    setTimeout(() => { if (leafletLoaded) initMap(order); }, 200);
  };

  const updateProfile = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/auth/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ name: user.name, latitude: user.latitude, longitude: user.longitude }),
    });
    if (res.ok) toast.success('Profile updated!');
    else toast.error('Failed to update profile');
  };

  const getLocation = () => {
    if (!navigator.geolocation) return toast.error('Geolocation not supported');
    navigator.geolocation.getCurrentPosition(pos => {
      setUser(prev => ({ ...prev, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
      toast.info('Location updated! Press Save to confirm.');
    });
  };

  const statusStyle = (s) => ({ pending: 'status-pending', accepted: 'status-accepted', completed: 'status-completed' })[s] || 'status-pending';

  if (loading) return (
    <div className="dashboard-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div style={{ textAlign: 'center' }}>
        <i className="fas fa-spinner fa-spin" style={{ fontSize: '2.5rem', color: 'var(--primary)', marginBottom: '1rem', display: 'block' }}></i>
        <p style={{ color: 'var(--text-muted)' }}>Loading your orders...</p>
      </div>
    </div>
  );

  return (
    <div className="dashboard-page">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossOrigin="" />
      <Script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" strategy="afterInteractive" onLoad={() => { setLeafletLoaded(true); if (trackingOrder) initMap(trackingOrder); }} />

      <div className="page-header">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1><i className="fas fa-store" style={{ color: 'var(--primary)', marginRight: '10px' }}></i>Retailer Dashboard</h1>
            {user && <p style={{ color: 'var(--text-muted)', marginTop: '2px', fontSize: '0.9rem' }}>Welcome, <strong>{user.name}</strong></p>}
          </div>
          <div className="tabs-bar">
            {[
              { key: 'orders', icon: 'fa-receipt', label: `My Orders (${orders.length})` },
              { key: 'settings', icon: 'fa-map-marker-alt', label: 'Delivery Settings' },
            ].map(t => (
              <button key={t.key} className={`tab-btn ${activeTab === t.key ? 'active' : ''}`} onClick={() => { setActiveTab(t.key); setTrackingOrder(null); }}>
                <i className={`fas ${t.icon}`} style={{ marginRight: '6px' }}></i>{t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingBottom: '4rem' }}>
        {activeTab === 'orders' && (
          <div className="stats-grid" style={{ marginBottom: '2rem' }}>
            <div className="stat-card"><p className="label">Total Orders</p><p className="value">{orders.length}</p></div>
            <div className="stat-card"><p className="label">Pending</p><p className="value" style={{ color: 'var(--info)' }}>{orders.filter(o => o.status === 'pending').length}</p><span className="badge badge-info">In Queue</span></div>
            <div className="stat-card"><p className="label">On the Way</p><p className="value" style={{ color: 'var(--warning)' }}>{orders.filter(o => o.status === 'accepted').length}</p><span className="badge badge-warning">Active</span></div>
            <div className="stat-card"><p className="label">Completed</p><p className="value" style={{ color: 'var(--success)' }}>{orders.filter(o => o.status === 'completed').length}</p><span className="badge badge-success">Done</span></div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div style={{ display: 'grid', gap: '1.25rem' }}>
            {orders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem', background: 'white', borderRadius: '20px' }}>
                <i className="fas fa-shopping-bag" style={{ fontSize: '3rem', color: 'var(--border)', marginBottom: '1rem', display: 'block' }}></i>
                <h3 style={{ color: 'var(--text-muted)' }}>No orders yet</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Browse and order products from wholesalers</p>
                <a href="/retailer-products" className="cta-primary"><i className="fas fa-store"></i> Browse Products</a>
              </div>
            ) : orders.map(order => (
              <div key={order.id} className="order-card" style={{ borderLeftColor: order.status === 'completed' ? '#10b981' : order.status === 'accepted' ? '#f59e0b' : 'var(--primary)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: '700', fontSize: '1.05rem' }}>Order #{order.id.substring(0, 8).toUpperCase()}</p>
                    <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}><i className="fas fa-clock" style={{ marginRight: '4px' }}></i>{new Date(order.created_at).toLocaleString()}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <span className={`order-status ${statusStyle(order.status)}`}>{order.status?.toUpperCase()}</span>
                    {order.status === 'accepted' && (
                      <button className="cta-primary" onClick={() => openTracking(order)} style={{ padding: '0.4rem 1rem', fontSize: '0.8rem' }}>
                        <i className="fas fa-map-marker-alt"></i> Track Live
                      </button>
                    )}
                  </div>
                </div>
                <div style={{ background: 'var(--light-bg)', borderRadius: '10px', padding: '1rem', marginBottom: '0.75rem' }}>
                  <p style={{ margin: '0 0 0.5rem', fontWeight: '600', fontSize: '0.875rem' }}><i className="fas fa-warehouse" style={{ marginRight: '6px', color: 'var(--secondary)' }}></i>Wholesaler: {order.wholesaler?.name}</p>
                  {order.items?.map((item, i) => (<p key={i} style={{ margin: '3px 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>• {item.product?.name} × {item.quantity} @ NPR {item.retailer_price_per_unit}</p>))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <p style={{ margin: 0, fontWeight: '700', color: 'var(--primary)', fontSize: '1.1rem' }}>Total: NPR {parseFloat(order.total_retailer_price || 0).toFixed(2)}</p>
                  {order.delivery_person && (<span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}><i className="fas fa-motorcycle" style={{ color: '#10b981' }}></i>Driver: {order.delivery_person.name}</span>)}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'track' && trackingOrder && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <h2 style={{ margin: 0 }}><i className="fas fa-map-marked-alt" style={{ color: 'var(--primary)', marginRight: '10px' }}></i>Live Tracking — #{trackingOrder.id.substring(0, 8).toUpperCase()}</h2>
              <button onClick={() => { setActiveTab('orders'); setTrackingOrder(null); }} className="cta-secondary"><i className="fas fa-arrow-left"></i> Back to Orders</button>
            </div>
            <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
              {[{ color: '#3b82f6', icon: '📦', label: 'Pickup (Wholesaler)' }, { color: '#10b981', icon: '🏍️', label: 'Driver (Live)' }, { color: '#e63946', icon: '🏪', label: 'Delivery (Your Shop)' }].map((l, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: '500' }}><div style={{ width: '14px', height: '14px', borderRadius: '50%', background: l.color }}></div>{l.icon} {l.label}</div>
              ))}
            </div>
            <div className="map-wrapper"><div id="tracking-map"></div></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1.5rem' }}>
              <div style={{ background: 'white', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
                <p style={{ margin: '0 0 4px', fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Driver</p>
                <p style={{ margin: 0, fontWeight: '700', fontSize: '1.05rem' }}>{trackingOrder.delivery_person?.name || '🔍 Searching...'}</p>
              </div>
              <div style={{ background: '#fff3cd', padding: '1.25rem', borderRadius: '12px', border: '1px solid #ffd166' }}>
                <p style={{ margin: '0 0 4px', fontSize: '0.75rem', color: '#92400e', textTransform: 'uppercase', fontWeight: '600' }}>Status</p>
                <p style={{ margin: 0, fontWeight: '700', color: '#92400e' }}>ON THE WAY</p>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#78350f' }}>Updates every 15 seconds</p>
              </div>
              <div style={{ background: '#f0fdf4', padding: '1.25rem', borderRadius: '12px', border: '1px solid #6ee7b7' }}>
                <p style={{ margin: '0 0 4px', fontSize: '0.75rem', color: '#065f46', textTransform: 'uppercase', fontWeight: '600' }}>Order Total</p>
                <p style={{ margin: 0, fontWeight: '800', fontSize: '1.2rem', color: '#059669' }}>NPR {parseFloat(trackingOrder.total_retailer_price || 0).toFixed(2)}</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && user && (
          <div style={{ maxWidth: '580px', margin: '0 auto' }}>
            <div style={{ background: 'white', borderRadius: '20px', padding: '2.5rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
              <h2 style={{ marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '10px' }}><i className="fas fa-map-marker-alt" style={{ color: 'var(--primary)' }}></i> Delivery Location</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '2rem' }}>Set your shop location to receive accurate deliveries</p>
              <form onSubmit={updateProfile}>
                <div className="form-group"><label>Shop Name</label><input type="text" value={user.name || ''} onChange={e => setUser({ ...user, name: e.target.value })} /></div>
                <div style={{ background: 'var(--light-bg)', borderRadius: '12px', padding: '1.25rem', marginBottom: '1.5rem' }}>
                  <div className="form-row" style={{ margin: 0 }}>
                    <div><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Latitude</label><input type="text" value={user.latitude || ''} readOnly style={{ background: 'white' }} /></div>
                    <div><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Longitude</label><input type="text" value={user.longitude || ''} readOnly style={{ background: 'white' }} /></div>
                  </div>
                  <button type="button" onClick={getLocation} className="cta-secondary" style={{ width: '100%', marginTop: '1rem', color: 'var(--secondary)', borderColor: 'var(--secondary)' }}>
                    <i className="fas fa-crosshairs"></i> Get My Current Location
                  </button>
                </div>
                {(!user.latitude || !user.longitude) && (
                  <div style={{ background: '#fff3e0', border: '1px solid #ffb74d', borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1.25rem', fontSize: '0.85rem', color: '#e65100' }}>
                    <i className="fas fa-exclamation-triangle" style={{ marginRight: '8px' }}></i>Location is required to enable checkout and receive deliveries.
                  </div>
                )}
                <button type="submit" className="cta-primary" style={{ width: '100%' }}><i className="fas fa-save"></i> Save Settings</button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import { useToast } from '@/components/Toast';

const PUSHER_KEY = "22afafc58c78ec1812f0";
const PUSHER_CLUSTER = "ap2";

export default function DeliveryDashboard() {
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState('0.00');
  const [earnings, setEarnings] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [currentOrder, setCurrentOrder] = useState(null);
  const [activeTab, setActiveTab] = useState('map');
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [locLoading, setLocLoading] = useState(false); // ✅ fix: loading state for location

  const mapRef = useRef(null);
  const markerGroupRef = useRef(null);
  const routeLineRef = useRef(null);
  const liveMarkerRef = useRef(null);
  const router = useRouter();
  const toast = useToast();

  /* ── Load data on mount ── */
  useEffect(() => {
    fetchData();

    // Initial poll as fallback
    const poll = setInterval(() => fetchPendingOrders(), 60000);
    return () => clearInterval(poll);
  }, [router]);

  /* ── Pusher Real-time Notifications ── */
  useEffect(() => {
    if (!window.Pusher || !user) return;

    const pusher = new window.Pusher(PUSHER_KEY, {
      cluster: PUSHER_CLUSTER,
    });

    const channel = pusher.subscribe('delivery-fleet');
    channel.bind('notification', (data) => {
      console.log('Real-time order notification:', data);
      fetchPendingOrders();
      // Optional: Browser notification or sound
      if (Notification.permission === "granted") {
        new Notification("New Order Available!", { body: data.body });
      }
    });

    // Also subscribe to personal notifications
    const personalChannel = pusher.subscribe(`user-${user.id}`);
    personalChannel.bind('notification', (data) => {
      console.log('Personal notification:', data);
      fetchData();
    });

    return () => {
      pusher.unsubscribe('delivery-fleet');
      pusher.unsubscribe(`user-${user.id}`);
    };
  }, [user]);

  /* ── Broadcast live location every 20s while on delivery ── */
  useEffect(() => {
    if (!currentOrder || !navigator.geolocation) return;
    const broadcast = () => {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        try {
          await fetch('/api/auth/me', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
          });
          // Update live marker on map
          if (window.L && mapRef.current && liveMarkerRef.current) {
            liveMarkerRef.current.setLatLng([pos.coords.latitude, pos.coords.longitude]);
          }
        } catch (e) { console.error('Loc update fail', e); }
      });
    };
    broadcast();
    const iv = setInterval(broadcast, 20000);
    return () => clearInterval(iv);
  }, [currentOrder]);

  const fetchData = async () => {
    try {
      const [uRes, wRes, oRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/wallet'),
        fetch('/api/orders'),
      ]);
      if (!uRes.ok) { router.push('/delivery-login'); return; }
      const userData = await uRes.json();
      if (userData.role !== 'delivery') { router.push('/'); return; }
      setUser(userData);
      setWallet(Number(userData.wallet_balance || 0).toFixed(2));
      if (wRes.ok) setEarnings(await wRes.json());
      if (oRes.ok) {
        const all = await oRes.json();
        const active = all.find(o => o.status === 'accepted');
        if (active) setCurrentOrder({ ...active, order_id: active.id, pickup: active.wholesaler, delivery: active.retailer });
        setPendingOrders(all.filter(o => o.status === 'pending'));
      }
    } catch (err) { console.error(err); router.push('/delivery-login'); }
    finally { setPageLoading(false); }
  };

  const fetchPendingOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      if (res.ok) {
        const all = await res.json();
        setPendingOrders(all.filter(o => o.status === 'pending'));
      }
    } catch {}
  };

  /* ── Map init / update ── */
  const initMap = (order) => {
    if (!window.L) return;
    const center = order?.pickup?.latitude
      ? [order.pickup.latitude, order.pickup.longitude]
      : user?.latitude ? [user.latitude, user.longitude] : [27.7172, 85.3240];
    if (!mapRef.current) {
      mapRef.current = window.L.map('delivery-map').setView(center, 13);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(mapRef.current);
    }
    if (order) drawRoute(order);
    else if (user?.latitude) {
      const icon = makeIcon('#10b981');
      window.L.marker([user.latitude, user.longitude], { icon }).bindPopup('📍 Your location').addTo(mapRef.current);
    }
  };

  const makeIcon = (color) => window.L.divIcon({
    className: '',
    html: `<div style="width:32px;height:32px;background:${color};border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;color:white;font-weight:700;font-size:13px;"></div>`,
    iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -18],
  });

  const drawRoute = (order) => {
    if (!window.L || !mapRef.current) return;
    if (!markerGroupRef.current) markerGroupRef.current = window.L.layerGroup().addTo(mapRef.current);
    markerGroupRef.current.clearLayers();
    if (routeLineRef.current) { mapRef.current.removeLayer(routeLineRef.current); routeLineRef.current = null; }
    const points = [];
    if (order.pickup?.latitude) {
      window.L.marker([order.pickup.latitude, order.pickup.longitude], { icon: makeIcon('#3b82f6') })
        .bindPopup(`<b>📦 Pickup</b><br>${order.pickup.name}`)
        .addTo(markerGroupRef.current);
      points.push([order.pickup.latitude, order.pickup.longitude]);
    }
    if (order.delivery?.latitude) {
      window.L.marker([order.delivery.latitude, order.delivery.longitude], { icon: makeIcon('#e63946') })
        .bindPopup(`<b>🏪 Deliver To</b><br>${order.delivery.name}`)
        .addTo(markerGroupRef.current);
      points.push([order.delivery.latitude, order.delivery.longitude]);
    }
    if (user?.latitude) {
      liveMarkerRef.current = window.L.marker([user.latitude, user.longitude], { icon: makeIcon('#10b981') })
        .bindPopup('<b>🏍️ You (Live)</b>')
        .addTo(markerGroupRef.current);
    }
    if (points.length >= 2) {
      routeLineRef.current = window.L.polyline(points, { color: '#e63946', weight: 4, dashArray: '8 6', opacity: 0.85 }).addTo(mapRef.current);
      mapRef.current.fitBounds(routeLineRef.current.getBounds(), { padding: [50, 50] });
    }
  };

  const acceptOrder = async (orderId, orderData) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/accept`, {
        method: 'PATCH'
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentOrder({ ...orderData, order_id: orderId, pickup: orderData.wholesaler, delivery: orderData.retailer });
        setPendingOrders(prev => prev.filter(o => o.id !== orderId));
        setActiveTab('map');
        setTimeout(() => { if (leafletLoaded) drawRoute({ pickup: orderData.wholesaler, delivery: orderData.retailer }); }, 200);
      } else { toast.error(data.msg || 'Failed to accept order'); }
    } catch { toast.error('Server error'); }
    finally { setActionLoading(false); }
  };

  const completeOrder = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/orders/${currentOrder.order_id || currentOrder.id}/complete`, {
        method: 'PATCH'
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Delivery complete! Earned: NPR ${data.profit}`);
        setCurrentOrder(null);
        setWallet(prev => (parseFloat(prev) + parseFloat(data.profit || 0)).toFixed(2));
        if (markerGroupRef.current) markerGroupRef.current.clearLayers();
        if (routeLineRef.current && mapRef.current) { mapRef.current.removeLayer(routeLineRef.current); routeLineRef.current = null; }
        fetchPendingOrders();
        const wRes = await fetch('/api/wallet');
        if (wRes.ok) setEarnings(await wRes.json());
      } else { toast.error(data.msg || 'Error completing order'); }
    } catch { toast.error('Server error'); }
    finally { setActionLoading(false); }
  };

  const getLocation = () => {
    if (!navigator.geolocation) return toast.error('Geolocation not supported');
    setLocLoading(true); // ✅ fixed: state declared above
    navigator.geolocation.getCurrentPosition(
      pos => {
        setUser(prev => ({ ...prev, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
        setLocLoading(false);
      },
      () => setLocLoading(false)
    );
  };

  const updateProfile = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/auth/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: user.name, latitude: user.latitude, longitude: user.longitude }),
    });
    if (res.ok) toast.success('Profile updated!');
  };

  const estimatedCommission = currentOrder
    ? (parseFloat(currentOrder.total_retailer_price || 0) * 0.1).toFixed(2)
    : '0.00';

  if (pageLoading) return (
    <div className="dashboard-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div style={{ textAlign: 'center' }}>
        <i className="fas fa-motorcycle" style={{ fontSize: '3rem', color: '#10b981', marginBottom: '1rem', display: 'block', animation: 'pulse 1.5s infinite' }}></i>
        <p style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Connecting to dashboard...</p>
      </div>
    </div>
  );

  return (
    <div className="dashboard-page">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossOrigin="" />
      <Script
        src="https://js.pusher.com/8.0/pusher.min.js"
        onLoad={() => {
          console.log('Pusher loaded');
          if (Notification.permission === "default") {
            Notification.requestPermission();
          }
        }}
      />
      <Script
        src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
        strategy="afterInteractive"
        onLoad={() => { setLeafletLoaded(true); if (activeTab === 'map') setTimeout(() => initMap(currentOrder), 200); }}
      />

      {/* Header */}
      <div className="page-header" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1><i className="fas fa-motorcycle" style={{ color: '#10b981', marginRight: '10px' }}></i>Delivery Dashboard</h1>
            {user && <p style={{ color: 'var(--text-muted)', marginTop: '2px', fontSize: '0.9rem' }}>Welcome, <strong>{user.name}</strong></p>}
          </div>
          {/* Wallet Badge */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: 'white', padding: '0.75rem 1.5rem', borderRadius: '12px', textAlign: 'center', boxShadow: '0 4px 15px rgba(16,185,129,0.35)' }}>
              <p style={{ margin: 0, fontSize: '0.7rem', opacity: 0.8 }}>WALLET BALANCE</p>
              <p style={{ margin: 0, fontWeight: '800', fontSize: '1.3rem' }}>NPR {wallet}</p>
            </div>
            {/* Status indicator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: currentOrder ? '#fff3e0' : '#f0fdf4', padding: '0.6rem 1rem', borderRadius: '10px', border: `1px solid ${currentOrder ? '#ffb74d' : '#6ee7b7'}` }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: currentOrder ? '#f59e0b' : '#10b981', animation: 'pulse 2s infinite' }}></div>
              <span style={{ fontWeight: '600', fontSize: '0.85rem', color: currentOrder ? '#92400e' : '#065f46' }}>
                {currentOrder ? 'On Delivery' : 'Online & Searching'}
              </span>
            </div>
          </div>
          <div className="tabs-bar">
            {[
              { key: 'map', icon: 'fa-map-marked-alt', label: 'Live Map' },
              { key: 'orders', icon: 'fa-inbox', label: `Pending (${pendingOrders.length})` },
              { key: 'earnings', icon: 'fa-wallet', label: 'Earnings' },
              { key: 'settings', icon: 'fa-cog', label: 'Settings' },
            ].map(t => (
              <button key={t.key} className={`tab-btn ${activeTab === t.key ? 'active' : ''}`}
                onClick={() => { setActiveTab(t.key); if (t.key === 'map' && leafletLoaded) setTimeout(() => initMap(currentOrder), 100); }}>
                <i className={`fas ${t.icon}`} style={{ marginRight: '6px' }}></i>{t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingBottom: '4rem' }}>

        {/* ── MAP TAB ── */}
        {activeTab === 'map' && (
          <div>
            {/* Active delivery card */}
            {currentOrder && (
              <div style={{ background: 'white', border: '2px solid #f59e0b', borderRadius: '20px', padding: '1.5rem', marginBottom: '2rem', boxShadow: 'var(--shadow-md)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px', color: '#92400e' }}>
                    <i className="fas fa-truck" style={{ color: '#f59e0b' }}></i> Active Delivery
                  </h3>
                  <span style={{ background: '#fef3c7', color: '#92400e', padding: '0.25rem 0.75rem', borderRadius: '50px', fontWeight: '700', fontSize: '0.8rem' }}>IN PROGRESS</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                  <div style={{ background: '#eff6ff', padding: '1rem', borderRadius: '12px' }}>
                    <p style={{ margin: '0 0 4px', fontSize: '0.7rem', color: '#1e40af', fontWeight: '700', textTransform: 'uppercase' }}>📦 Pickup From</p>
                    <p style={{ margin: 0, fontWeight: '700', fontSize: '1rem' }}>{currentOrder.pickup?.name || 'N/A'}</p>
                  </div>
                  <div style={{ background: '#fef2f2', padding: '1rem', borderRadius: '12px' }}>
                    <p style={{ margin: '0 0 4px', fontSize: '0.7rem', color: '#991b1b', fontWeight: '700', textTransform: 'uppercase' }}>🏪 Deliver To</p>
                    <p style={{ margin: 0, fontWeight: '700', fontSize: '1rem' }}>{currentOrder.delivery?.name || 'N/A'}</p>
                  </div>
                  <div style={{ background: '#f0fdf4', padding: '1rem', borderRadius: '12px' }}>
                    <p style={{ margin: '0 0 4px', fontSize: '0.7rem', color: '#065f46', fontWeight: '700', textTransform: 'uppercase' }}>💰 Your Commission</p>
                    <p style={{ margin: 0, fontWeight: '800', fontSize: '1.2rem', color: '#059669' }}>NPR {estimatedCommission}</p>
                  </div>
                </div>
                <button
                  onClick={completeOrder}
                  disabled={actionLoading}
                  className="cta-primary"
                  style={{ width: '100%', padding: '1rem', fontSize: '1rem', background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 15px rgba(16,185,129,0.4)' }}
                >
                  {actionLoading
                    ? <><i className="fas fa-spinner fa-spin"></i> Processing...</>
                    : <><i className="fas fa-check-circle"></i> Mark as Delivered & Collect Payment</>}
                </button>
              </div>
            )}

            {!currentOrder && (
              <div style={{ background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)', border: '1px solid #6ee7b7', borderRadius: '16px', padding: '1.25rem 1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ width: '40px', height: '40px', background: '#10b981', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'pulse 2s infinite', flexShrink: 0 }}>
                  <i className="fas fa-search" style={{ color: 'white', fontSize: '1rem' }}></i>
                </div>
                <div>
                  <p style={{ margin: 0, fontWeight: '700', color: '#065f46' }}>🟢 Online — Looking for orders near you</p>
                  <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#047857' }}>New orders appear in the Pending tab. Refreshing every 20s.</p>
                </div>
                <button onClick={() => setActiveTab('orders')} className="cta-primary"
                  style={{ marginLeft: 'auto', background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 15px rgba(16,185,129,0.35)', flexShrink: 0 }}>
                  <i className="fas fa-inbox"></i> View Pending ({pendingOrders.length})
                </button>
              </div>
            )}

            {/* Map Legend */}
            <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
              {[{ color: '#3b82f6', label: '📦 Pickup (Wholesaler)' }, { color: '#10b981', label: '🏍️ You (Live)' }, { color: '#e63946', label: '🏪 Delivery (Retailer)' }]
                .map((l, i) => <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', fontWeight: '500' }}><div style={{ width: '12px', height: '12px', borderRadius: '50%', background: l.color }}></div>{l.label}</div>)}
            </div>

            <div className="map-wrapper">
              <div id="delivery-map" style={{ height: '480px', width: '100%' }}></div>
            </div>
          </div>
        )}

        {/* ── PENDING ORDERS TAB ── */}
        {activeTab === 'orders' && (
          <div>
            <h2 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <i className="fas fa-inbox" style={{ color: '#f59e0b' }}></i> Available Orders
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: '500', marginLeft: '4px' }}>— Auto-refreshing every 20s</span>
            </h2>
            {currentOrder && (
              <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: '12px', padding: '1rem 1.25rem', marginBottom: '1.5rem', fontSize: '0.9rem', color: '#92400e' }}>
                <i className="fas fa-exclamation-triangle" style={{ marginRight: '8px' }}></i>
                You already have an active delivery. Complete it before accepting a new order.
              </div>
            )}
            {pendingOrders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem', background: 'white', borderRadius: '20px', boxShadow: 'var(--shadow-sm)' }}>
                <i className="fas fa-search" style={{ fontSize: '3rem', color: 'var(--border)', marginBottom: '1rem', display: 'block' }}></i>
                <h3 style={{ color: 'var(--text-muted)' }}>No pending orders right now</h3>
                <p style={{ color: 'var(--text-muted)' }}>New orders from retailers will show here automatically</p>
              </div>
            ) : pendingOrders.map(order => {
              const commission = (parseFloat(order.total_retailer_price || 0) * 0.1).toFixed(2);
              return (
                <div key={order.id} className="order-card" style={{ borderLeftColor: '#10b981', marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div>
                      <p style={{ margin: 0, fontWeight: '700', fontSize: '1rem' }}>Order #{order.id.substring(0, 8).toUpperCase()}</p>
                      <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(order.created_at).toLocaleString()}</p>
                    </div>
                    <span className="order-status status-pending">PENDING</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div style={{ background: 'var(--light-bg)', padding: '0.75rem', borderRadius: '10px' }}>
                      <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Pickup</p>
                      <p style={{ margin: '3px 0 0', fontWeight: '600', fontSize: '0.9rem' }}>{order.wholesaler?.name}</p>
                    </div>
                    <div style={{ background: 'var(--light-bg)', padding: '0.75rem', borderRadius: '10px' }}>
                      <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600' }}>Deliver To</p>
                      <p style={{ margin: '3px 0 0', fontWeight: '600', fontSize: '0.9rem' }}>{order.retailer?.name}</p>
                    </div>
                    <div style={{ background: '#f0fdf4', padding: '0.75rem', borderRadius: '10px' }}>
                      <p style={{ margin: 0, fontSize: '0.7rem', color: '#065f46', textTransform: 'uppercase', fontWeight: '700' }}>💰 You Earn</p>
                      <p style={{ margin: '3px 0 0', fontWeight: '800', fontSize: '1.1rem', color: '#059669' }}>NPR {commission}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button
                      onClick={() => acceptOrder(order.id, order)}
                      disabled={actionLoading || !!currentOrder}
                      className="cta-primary"
                      style={{ flex: 1, background: 'linear-gradient(135deg, #10b981, #059669)', boxShadow: '0 4px 15px rgba(16,185,129,0.35)' }}
                    >
                      {actionLoading ? <><i className="fas fa-spinner fa-spin"></i> Accepting...</> : <><i className="fas fa-check"></i> Accept & Navigate</>}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── EARNINGS TAB ── */}
        {activeTab === 'earnings' && (
          <div style={{ maxWidth: '680px', margin: '0 auto' }}>
            {/* Summary */}
            <div className="stats-grid" style={{ marginBottom: '2rem' }}>
              <div className="stat-card">
                <p className="label">Total Earnings</p>
                <p className="value" style={{ color: '#10b981' }}>NPR {wallet}</p>
                <span className="badge badge-success">Wallet</span>
              </div>
              <div className="stat-card">
                <p className="label">Deliveries Done</p>
                <p className="value">{earnings.filter(e => e.type === 'credit').length}</p>
              </div>
            </div>
            <h2 style={{ marginBottom: '1.25rem', fontSize: '1.25rem' }}><i className="fas fa-history" style={{ color: '#10b981', marginRight: '8px' }}></i>Transaction History</h2>
            {earnings.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', background: 'white', borderRadius: '20px' }}>
                <i className="fas fa-wallet" style={{ fontSize: '3rem', color: 'var(--border)', marginBottom: '1rem', display: 'block' }}></i>
                <h3 style={{ color: 'var(--text-muted)' }}>No transactions yet</h3>
                <p style={{ color: 'var(--text-muted)' }}>Complete your first delivery to start earning</p>
              </div>
            ) : earnings.map(t => (
              <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.25rem', background: 'white', borderRadius: '12px', marginBottom: '0.75rem', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: t.type === 'credit' ? '#d1fae5' : '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <i className={`fas ${t.type === 'credit' ? 'fa-arrow-down' : 'fa-arrow-up'}`} style={{ color: t.type === 'credit' ? '#059669' : '#dc2626' }}></i>
                  </div>
                  <div>
                    <p style={{ margin: 0, fontWeight: '700', fontSize: '0.95rem' }}>{t.type === 'credit' ? '💰 Delivery Commission' : '💸 Deduction'}</p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>{new Date(t.created_at).toLocaleString()}</p>
                    {t.description && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>{t.description}</p>}
                  </div>
                </div>
                <p style={{ margin: 0, fontWeight: '800', fontSize: '1.1rem', color: t.type === 'credit' ? '#059669' : '#dc2626' }}>
                  {t.type === 'credit' ? '+' : '-'} NPR {parseFloat(t.amount).toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* ── SETTINGS TAB ── */}
        {activeTab === 'settings' && user && (
          <div style={{ maxWidth: '580px', margin: '0 auto' }}>
            <div style={{ background: 'white', borderRadius: '20px', padding: '2.5rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
              <h2 style={{ marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-cog" style={{ color: '#10b981' }}></i> Account Settings
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '2rem' }}>Update your profile and live location for delivery matching</p>
              <form onSubmit={updateProfile}>
                <div className="form-group">
                  <label>Display Name</label>
                  <input type="text" value={user.name || ''} onChange={e => setUser({ ...user, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={user.email || ''} readOnly style={{ background: 'var(--light-bg)' }} />
                </div>
                <div style={{ background: 'var(--light-bg)', borderRadius: '12px', padding: '1.25rem', marginBottom: '1.5rem' }}>
                  <p style={{ fontWeight: '600', fontSize: '0.875rem', marginBottom: '0.75rem' }}><i className="fas fa-map-marker-alt" style={{ color: '#10b981', marginRight: '6px' }}></i>Your Current Location</p>
                  <div className="form-row" style={{ margin: 0 }}>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Latitude</label>
                      <input type="text" value={user.latitude || 'Not set'} readOnly style={{ background: 'white', fontSize: '0.9rem' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Longitude</label>
                      <input type="text" value={user.longitude || 'Not set'} readOnly style={{ background: 'white', fontSize: '0.9rem' }} />
                    </div>
                  </div>
                  <button type="button" onClick={getLocation} disabled={locLoading}
                    className="cta-secondary"
                    style={{ width: '100%', marginTop: '1rem', color: '#10b981', borderColor: '#10b981' }}>
                    {locLoading ? <><i className="fas fa-spinner fa-spin"></i> Getting location...</> : <><i className="fas fa-crosshairs"></i> Update Live Location</>}
                  </button>
                </div>
                <button type="submit" className="cta-primary" style={{ width: '100%', background: 'linear-gradient(135deg, #10b981, #059669)' }}>
                  <i className="fas fa-save"></i> Save Profile
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

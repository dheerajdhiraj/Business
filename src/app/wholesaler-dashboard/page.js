"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/Toast';

export default function WholesalerDashboard() {
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('products');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [editProduct, setEditProduct] = useState(null);
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    const init = async () => {
      const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
      if (!res.ok) { router.push('/wholesaler-login'); return; }
      const userData = await res.json();
      if (userData.role !== 'wholesaler') { router.push('/'); return; }
      setUser(userData);
      await Promise.all([loadProducts(), loadOrders()]);
      setPageLoading(false);
    };
    init();
    const poll = setInterval(() => loadOrders(), 20000);
    return () => clearInterval(poll);
  }, [router]);

  const loadProducts = async () => {
    const res = await fetch('/api/products', { credentials: 'same-origin' });
    if (res.ok) setProducts(await res.json());
  };

  const loadOrders = async () => {
    const res = await fetch('/api/orders', { credentials: 'same-origin' });
    if (res.ok) setOrders(await res.json());
  };

  const addProduct = async (e) => {
    e.preventDefault(); setLoading(true);
    const form = e.target;
    const fd = new FormData();
    fd.append('name', form.productName.value);
    fd.append('category', form.category.value);
    fd.append('basePrice', form.price.value);
    fd.append('stock', form.stock.value);
    fd.append('description', form.description.value);
    if (form.productImage.files[0]) fd.append('image', form.productImage.files[0]);
    try {
      const res = await fetch('/api/products', { method: 'POST', body: fd, credentials: 'same-origin' });
      if (res.ok) { toast.success('Product added!'); form.reset(); loadProducts(); setActiveTab('products'); }
      else { const d = await res.json(); toast.error(d.msg || 'Failed to add product'); }
    } catch { toast.error('Server error'); } finally { setLoading(false); }
  };

  const saveEdit = async (e) => {
    e.preventDefault(); setLoading(true);
    const form = e.target;
    try {
      const res = await fetch(`/api/products/${editProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          name: form.eName.value,
          base_price: form.ePrice.value,
          quantity: form.eStock.value,
          description: form.eDesc.value,
          category: form.eCat.value,
        }),
      });
      if (res.ok) { toast.success('Product updated!'); setEditProduct(null); loadProducts(); }
      else { const d = await res.json(); toast.error(d.msg || 'Update failed'); }
    } catch { toast.error('Server error'); } finally { setLoading(false); }
  };

  const deleteProduct = async (id) => {
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE', credentials: 'same-origin' });
    if (res.ok) { toast.success('Deleted product'); loadProducts(); }
    else { const d = await res.json(); toast.error(d.msg || 'Delete failed'); }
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
    });
  };

  const pendingOrders = orders.filter(o => o.status === 'pending').length;
  const completedOrders = orders.filter(o => o.status === 'completed').length;
  const totalEarnings = orders.filter(o => o.status === 'completed').reduce((a, o) => a + parseFloat(o.total_wholesaler_price || 0), 0);
  const statusConfig = {
    pending: { class: 'status-pending', icon: 'fa-clock' },
    accepted: { class: 'status-accepted', icon: 'fa-check' },
    completed: { class: 'status-completed', icon: 'fa-check-double' },
    cancelled: { class: 'status-cancelled', icon: 'fa-times' },
  };
  const CATS = ['groceries', 'electronics', 'clothing', 'home', 'stationery', 'baby'];

  if (pageLoading) return (
    <div className="dashboard-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <div style={{ textAlign: 'center' }}>
        <i className="fas fa-warehouse" style={{ fontSize: '3rem', color: 'var(--primary)', marginBottom: '1rem', display: 'block', animation: 'pulse 1.5s infinite' }}></i>
        <p style={{ color: 'var(--text-muted)', fontWeight: '600' }}>Loading your dashboard...</p>
      </div>
    </div>
  );

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1><i className="fas fa-warehouse" style={{ color: 'var(--primary)', marginRight: '10px' }}></i>Wholesaler Dashboard</h1>
            {user && <p style={{ color: 'var(--text-muted)', marginTop: '2px', fontSize: '0.9rem' }}>Welcome back, <strong>{user.name}</strong></p>}
          </div>
          <div className="tabs-bar">
            {[
              { key: 'products', icon: 'fa-boxes', label: 'Products' },
              { key: 'orders', icon: 'fa-receipt', label: `Orders (${orders.length})` },
              { key: 'add', icon: 'fa-plus', label: 'Add Product' },
              { key: 'settings', icon: 'fa-cog', label: 'Settings' },
            ].map(t => (
              <button key={t.key} className={`tab-btn ${activeTab === t.key ? 'active' : ''}`} onClick={() => setActiveTab(t.key)}>
                <i className={`fas ${t.icon}`} style={{ marginRight: '6px' }}></i>{t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingBottom: '4rem' }}>
        {(activeTab === 'products' || activeTab === 'orders') && (
          <div className="stats-grid">
            <div className="stat-card"><p className="label">Total Products</p><p className="value">{products.length}</p><span className="badge badge-info">Listed</span></div>
            <div className="stat-card"><p className="label">Pending Orders</p><p className="value" style={{ color: 'var(--warning)' }}>{pendingOrders}</p><span className="badge badge-warning">Awaiting</span></div>
            <div className="stat-card"><p className="label">Completed Orders</p><p className="value" style={{ color: 'var(--success)' }}>{completedOrders}</p><span className="badge badge-success">Done</span></div>
            <div className="stat-card"><p className="label">Total Earnings</p><p className="value" style={{ color: 'var(--primary)' }}>NPR {totalEarnings.toFixed(0)}</p><span className="badge badge-success">Revenue</span></div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <h2 style={{ fontSize: '1.25rem' }}>Your Products</h2>
              <button className="cta-primary" onClick={() => setActiveTab('add')}><i className="fas fa-plus"></i> Add New Product</button>
            </div>
            {products.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem', background: 'white', borderRadius: '20px', boxShadow: 'var(--shadow-sm)' }}>
                <i className="fas fa-box-open" style={{ fontSize: '3rem', color: 'var(--border)', marginBottom: '1rem', display: 'block' }}></i>
                <h3 style={{ color: 'var(--text-muted)' }}>No products yet</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Start by adding your first product</p>
                <button className="cta-primary" onClick={() => setActiveTab('add')}><i className="fas fa-plus"></i> Add Product</button>
              </div>
            ) : (
              <div className="featured-grid">
                {products.map(p => (
                  <div key={p.id} className="product-card-admin">
                    <img src={p.image_url || p.image || '/images/placeholder.jpg'} alt={p.name} />
                    <div className="body">
                      {p.category && <span style={{ fontSize: '0.7rem', background: '#f0f4ff', color: '#3b82f6', padding: '2px 8px', borderRadius: '20px', fontWeight: '600', textTransform: 'capitalize', display: 'inline-block', marginBottom: '6px' }}>{p.category}</span>}
                      <h4>{p.name}</h4>
                      <p className="price">NPR {parseFloat(p.base_price || 0).toFixed(2)}</p>
                      <p className="stock"><i className="fas fa-boxes" style={{ marginRight: '4px' }}></i>Stock: {p.quantity} units</p>
                      <div className="action-btns">
                        <button className="btn-sm btn-edit" onClick={() => setEditProduct(p)}><i className="fas fa-edit"></i> Edit</button>
                        <button className="btn-sm btn-danger" onClick={() => deleteProduct(p.id)}><i className="fas fa-trash"></i> Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ADD PRODUCT TAB */}
        {activeTab === 'add' && (
          <div style={{ maxWidth: '620px', margin: '0 auto' }}>
            <div style={{ background: 'white', borderRadius: '20px', padding: '2.5rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
              <h2 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-plus-circle" style={{ color: 'var(--primary)' }}></i> Add New Product
              </h2>
              <form onSubmit={addProduct}>
                <div className="form-group"><label>Product Name *</label><input type="text" name="productName" placeholder="e.g. Basmati Rice 25kg Bag" required /></div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Category *</label>
                    <select name="category" required>
                      <option value="">Select category</option>
                      {CATS.map(c => <option key={c} value={c} style={{ textTransform: 'capitalize' }}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group"><label>Base Price (NPR) *</label><input type="number" name="price" step="0.01" min="1" placeholder="e.g. 1500" required /></div>
                </div>
                <div className="form-group"><label>Stock Quantity *</label><input type="number" name="stock" min="0" placeholder="e.g. 100 units" required /></div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea name="description" rows="3" placeholder="Describe your product..." style={{ width: '100%', padding: '0.8rem 1rem', border: '2px solid var(--border)', borderRadius: '10px', fontSize: '0.95rem', resize: 'vertical' }}></textarea>
                </div>
                <div className="form-group"><label>Product Image *</label><input type="file" name="productImage" accept="image/*" required style={{ padding: '0.6rem' }} /></div>
                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button type="button" onClick={() => setActiveTab('products')} className="cta-secondary" style={{ flex: 1 }}>Cancel</button>
                  <button type="submit" className="cta-primary" disabled={loading} style={{ flex: 2 }}>
                    {loading ? <><i className="fas fa-spinner fa-spin"></i> Uploading...</> : <><i className="fas fa-cloud-upload-alt"></i> Add Product</>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div style={{ display: 'grid', gap: '1.25rem' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '0' }}>Received Orders</h2>
            {orders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem', background: 'white', borderRadius: '20px' }}>
                <i className="fas fa-inbox" style={{ fontSize: '3rem', color: 'var(--border)', marginBottom: '1rem', display: 'block' }}></i>
                <h3 style={{ color: 'var(--text-muted)' }}>No orders yet</h3>
                <p style={{ color: 'var(--text-muted)' }}>Orders from retailers will appear here</p>
              </div>
            ) : orders.map(order => (
              <div key={order.id} className="order-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: '700' }}>Order #{order.id.substring(0, 8).toUpperCase()}</p>
                    <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}><i className="fas fa-clock" style={{ marginRight: '4px' }}></i>{new Date(order.created_at).toLocaleString()}</p>
                  </div>
                  <span className={`order-status ${(statusConfig[order.status] || statusConfig.pending).class}`}>
                    <i className={`fas ${(statusConfig[order.status] || statusConfig.pending).icon}`} style={{ marginRight: '6px' }}></i>
                    {order.status?.toUpperCase()}
                  </span>
                </div>
                <div style={{ background: 'var(--light-bg)', borderRadius: '12px', padding: '1rem', marginBottom: '1rem' }}>
                  <p style={{ margin: '0 0 0.5rem', fontWeight: '600', fontSize: '0.875rem' }}><i className="fas fa-store" style={{ marginRight: '6px', color: 'var(--secondary)' }}></i>From: {order.retailer?.name}</p>
                  {order.items?.map((item, i) => (
                    <p key={i} style={{ margin: '4px 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>• {item.product?.name} × {item.quantity} — NPR {item.wholesaler_price_per_unit} each</p>
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <p style={{ margin: 0, fontWeight: '700', color: 'var(--primary)', fontSize: '1.1rem' }}>Earnings: NPR {parseFloat(order.total_wholesaler_price || 0).toFixed(2)}</p>
                  {order.delivery_person && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}><i className="fas fa-motorcycle" style={{ color: '#10b981', marginRight: '4px' }}></i>{order.delivery_person.name}</span>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && user && (
          <div style={{ maxWidth: '580px', margin: '0 auto' }}>
            <div style={{ background: 'white', borderRadius: '20px', padding: '2.5rem', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border)' }}>
              <h2 style={{ marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-cog" style={{ color: 'var(--primary)' }}></i> Shop Settings
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '2rem' }}>Update your shop profile and location</p>
              <form onSubmit={updateProfile}>
                <div className="form-group"><label>Shop Name</label><input type="text" value={user.name || ''} onChange={e => setUser({ ...user, name: e.target.value })} /></div>
                <div className="form-group"><label>Email</label><input type="email" value={user.email || ''} readOnly style={{ background: 'var(--light-bg)' }} /></div>
                <div style={{ background: 'var(--light-bg)', borderRadius: '12px', padding: '1.25rem', marginBottom: '1.5rem' }}>
                  <p style={{ fontWeight: '600', fontSize: '0.875rem', marginBottom: '0.5rem' }}><i className="fas fa-map-marker-alt" style={{ color: 'var(--primary)', marginRight: '6px' }}></i>Shop Location</p>
                  <div className="form-row" style={{ margin: 0 }}>
                    <div><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Latitude</label><input type="text" value={user.latitude || ''} readOnly style={{ background: 'white', fontSize: '0.9rem' }} /></div>
                    <div><label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Longitude</label><input type="text" value={user.longitude || ''} readOnly style={{ background: 'white', fontSize: '0.9rem' }} /></div>
                  </div>
                  <button type="button" onClick={getLocation} className="cta-secondary" style={{ width: '100%', marginTop: '1rem', color: 'var(--secondary)', borderColor: 'var(--secondary)' }}>
                    <i className="fas fa-location-crosshairs"></i> Update My Location
                  </button>
                </div>
                <button type="submit" className="cta-primary" style={{ width: '100%' }}><i className="fas fa-save"></i> Save Shop Details</button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* Edit Product Modal */}
      {editProduct && (
        <div className="modal" onClick={e => { if (e.target.className === 'modal') setEditProduct(null); }}>
          <div className="modal-content" style={{ padding: '2rem', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
            <button className="close-modal" onClick={() => setEditProduct(null)}>×</button>
            <h3 style={{ marginBottom: '1.5rem' }}>Edit Product</h3>
            <form onSubmit={saveEdit}>
              <div className="form-group"><label>Product Name</label><input type="text" name="eName" defaultValue={editProduct.name} required /></div>
              <div className="form-row">
                <div className="form-group">
                  <label>Category</label>
                  <select name="eCat" defaultValue={editProduct.category}>
                    <option value="">Select</option>
                    {CATS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group"><label>Base Price (NPR)</label><input type="number" name="ePrice" step="0.01" min="1" defaultValue={editProduct.base_price} required /></div>
              </div>
              <div className="form-group"><label>Stock Quantity</label><input type="number" name="eStock" min="0" defaultValue={editProduct.quantity} required /></div>
              <div className="form-group">
                <label>Description</label>
                <textarea name="eDesc" rows="3" defaultValue={editProduct.description || ''} style={{ width: '100%', padding: '0.8rem', border: '2px solid var(--border)', borderRadius: '10px', resize: 'vertical' }}></textarea>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button type="button" onClick={() => setEditProduct(null)} className="cta-secondary" style={{ flex: 1 }}>Cancel</button>
                <button type="submit" className="cta-primary" disabled={loading} style={{ flex: 2 }}>
                  {loading ? 'Saving...' : <><i className="fas fa-save"></i> Save Changes</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

const SkeletonCard = () => (
  <div className="skeleton-card">
    <div className="skeleton skeleton-img" />
    <div style={{ padding: '1rem' }}>
      <div className="skeleton skeleton-line medium" />
      <div className="skeleton skeleton-line short" style={{ marginTop: '8px' }} />
      <div className="skeleton skeleton-line" style={{ height: '36px', marginTop: '12px', borderRadius: '8px' }} />
    </div>
  </div>
);

const RetailerProductsContent = () => {
  const { user, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cartItems, setCartItems] = useState([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [showCartSidebar, setShowCartSidebar] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalQuantity, setModalQuantity] = useState(1);
  const [addedId, setAddedId] = useState(null);

  useEffect(() => {
    setCategory(searchParams.get('category') || '');
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);

  useEffect(() => {
    loadProducts();
    updateCartDisplay();
  }, [search, category]);

  const loadProducts = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (search) params.append('search', search);
    const url = `/api/products${params.toString() ? '?' + params : ''}`;
    try {
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(url, { headers });
      if (res.ok) setProducts(await res.json());
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const updateCartDisplay = () => {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    setCartItems(cart);
    setCartTotal(cart.reduce((a, i) => a + i.price * i.quantity, 0));
    setShowCartSidebar(cart.length > 0);
  };

  const addToCart = (product, qty = 1) => {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    const existing = cart.find(i => i.id === (product.id || product._id));
    const price = product.retailerPrice || parseFloat((parseFloat(product.basePrice || product.base_price || 0) * 1.1).toFixed(2));
    if (existing) {
      existing.quantity += qty;
    } else {
      cart.push({ id: product.id || product._id, name: product.name, price, quantity: qty, image: product.image, wholesalerId: product.wholesaler_id || product.wholesalerId });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartDisplay();
    setSelectedProduct(null);
    setAddedId(product.id || product._id);
    setTimeout(() => setAddedId(null), 1500);
  };

  return (
    <>
      {/* Page Hero */}
      <div className="products-hero">
        <div className="container">
          <h1><i className="fas fa-store" style={{ color: 'var(--primary)', marginRight: '12px' }}></i>Wholesale Marketplace</h1>
          <p>Browse products from verified wholesalers across Nepal</p>
        </div>
      </div>

      <section style={{ padding: '2rem 0 4rem' }}>
        <div className="container">
          {/* Guest Banner */}
          {!user && !authLoading && (
            <div className="guest-banner">
              <p><i className="fas fa-info-circle" style={{ color: 'var(--primary)', marginRight: '8px' }}></i>
                You&apos;re browsing as a guest. <strong>Login as a retailer</strong> to place orders.</p>
              <Link href="/retailer-login" className="cta-primary" style={{ padding: '0.55rem 1.25rem', fontSize: '0.875rem', flexShrink: 0 }}>
                <i className="fas fa-sign-in-alt"></i> Login to Order
              </Link>
            </div>
          )}

          {/* Search & Filter */}
          <div className="search-bar">
            <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
              <i className="fas fa-search" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}></i>
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ paddingLeft: '2.75rem', width: '100%', padding: '0.85rem 1rem 0.85rem 2.75rem', border: '2px solid var(--border)', borderRadius: '10px', fontSize: '0.95rem' }}
              />
            </div>
            <select value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">🏪 All Categories</option>
              <option value="groceries">🛒 Groceries</option>
              <option value="electronics">📱 Electronics</option>
              <option value="clothing">👗 Clothing</option>
              <option value="home">🏠 Home & Kitchen</option>
              <option value="stationery">📚 Stationery</option>
              <option value="baby">👶 Baby Products</option>
            </select>
          </div>

          {/* Results count */}
          {!loading && (
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
              {products.length === 0 ? 'No products found' : `Showing ${products.length} product${products.length > 1 ? 's' : ''}`}
              {category && <span> in <strong style={{ color: 'var(--dark)' }}>{category}</strong></span>}
            </p>
          )}

          {/* Products Grid */}
          <div className="featured-grid">
            {loading
              ? Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)
              : products.length === 0
              ? (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '4rem 0' }}>
                  <i className="fas fa-box-open" style={{ fontSize: '3rem', color: 'var(--text-muted)', marginBottom: '1rem', display: 'block' }}></i>
                  <h3 style={{ color: 'var(--text-muted)' }}>No products found</h3>
                  <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Try a different category or search term</p>
                </div>
              )
              : products.map(p => {
                const rPrice = p.retailerPrice || (parseFloat(p.base_price || p.basePrice || 0) * 1.1).toFixed(2);
                const isAdded = addedId === (p.id || p._id);
                return (
                  <div key={p.id || p._id} className="feature-card">
                    <div className="card-image" onClick={() => { setSelectedProduct(p); setModalQuantity(1); }} style={{ cursor: 'pointer', position: 'relative' }}>
                      <img src={p.image || '/images/placeholder.jpg'} alt={p.name} />
                      {p.category && (
                        <span style={{ position: 'absolute', top: '10px', left: '10px', background: 'rgba(0,0,0,0.6)', color: 'white', padding: '3px 10px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: '600', textTransform: 'capitalize' }}>{p.category}</span>
                      )}
                    </div>
                    <div className="card-content">
                      <h3 onClick={() => { setSelectedProduct(p); setModalQuantity(1); }} style={{ cursor: 'pointer', marginBottom: '0.25rem' }}>{p.name}</h3>
                      <p className="price">NPR {Number(rPrice).toFixed(2)} <span>incl. margin</span></p>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                        <i className="fas fa-boxes" style={{ marginRight: '4px' }}></i>
                        Stock: {p.quantity || p.stock} units
                      </p>
                      <button
                        className="read-more"
                        onClick={() => addToCart(p)}
                        style={{ background: isAdded ? 'linear-gradient(135deg, #10b981, #059669)' : undefined }}
                      >
                        <i className={`fas ${isAdded ? 'fa-check' : 'fa-cart-plus'}`}></i>
                        {isAdded ? 'Added!' : 'Add to Cart'}
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </section>

      {/* Cart Sidebar */}
      {showCartSidebar && (
        <div className="cart-sidebar">
          <div className="cart-sidebar-header">
            <span style={{ fontWeight: '700', fontSize: '0.95rem' }}>
              <i className="fas fa-shopping-cart" style={{ marginRight: '8px' }}></i>
              Cart ({cartItems.reduce((a, i) => a + i.quantity, 0)} items)
            </span>
            <button onClick={() => setShowCartSidebar(false)} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.6)', cursor: 'pointer', fontSize: '1.1rem' }}>
              <i className="fas fa-times"></i>
            </button>
          </div>
          <div className="cart-sidebar-body">
            {cartItems.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                <img src={item.image || '/images/placeholder.jpg'} alt={item.name} style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.8rem', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>x{item.quantity} = NPR {(item.price * item.quantity).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="cart-sidebar-footer">
            <p style={{ fontWeight: '700', marginBottom: '0.75rem', fontSize: '1rem' }}>Total: <span style={{ color: 'var(--primary)' }}>NPR {cartTotal.toFixed(2)}</span></p>
            <Link href="/cart" className="cta-primary" style={{ width: '100%', display: 'flex', justifyContent: 'center', padding: '0.7rem' }}>
              <i className="fas fa-arrow-right"></i> View Cart & Checkout
            </Link>
          </div>
        </div>
      )}

      {/* Product Modal */}
      {selectedProduct && (
        <div className="modal" onClick={e => { if (e.target.className === 'modal') setSelectedProduct(null); }}>
          <div className="modal-content" style={{ position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
            <button className="close-modal" onClick={() => setSelectedProduct(null)}>×</button>
            <img className="modal-product-image" src={selectedProduct.image || '/images/placeholder.jpg'} alt={selectedProduct.name} />
            <div style={{ padding: '1.5rem' }}>
              <h2 style={{ fontSize: '1.4rem', marginBottom: '0.5rem' }}>{selectedProduct.name}</h2>
              <p style={{ fontSize: '1.5rem', color: 'var(--primary)', fontWeight: '800', marginBottom: '0.5rem' }}>
                NPR {(parseFloat(selectedProduct.retailerPrice || selectedProduct.base_price || selectedProduct.basePrice || 0) * (selectedProduct.retailerPrice ? 1 : 1.1)).toFixed(2)}
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '400', marginLeft: '8px' }}>(incl. 10% margin)</span>
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                <i className="fas fa-boxes" style={{ marginRight: '6px' }}></i>
                {selectedProduct.quantity || selectedProduct.stock} units available
              </p>
              {selectedProduct.description && (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.6', marginBottom: '1.25rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                  {selectedProduct.description}
                </p>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
                <label style={{ fontWeight: '600', fontSize: '0.9rem' }}>Quantity:</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button className="qty-btn" onClick={() => setModalQuantity(q => Math.max(1, q - 1))}>−</button>
                  <span className="qty-val">{modalQuantity}</span>
                  <button className="qty-btn" onClick={() => setModalQuantity(q => Math.min(selectedProduct.quantity || selectedProduct.stock || 999, q + 1))}>+</button>
                </div>
              </div>
              <button className="cta-primary add-to-cart-modal" style={{ width: '100%', padding: '0.9rem', fontSize: '1rem' }} onClick={() => addToCart(selectedProduct, modalQuantity)}>
                <i className="fas fa-cart-plus"></i> Add {modalQuantity} to Cart — NPR {(parseFloat(selectedProduct.retailerPrice || (parseFloat(selectedProduct.base_price || selectedProduct.basePrice || 0) * 1.1)) * modalQuantity).toFixed(2)}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default function RetailerProducts() {
  return (
    <Suspense fallback={
      <div>
        <div className="products-hero"><div className="container"><h1>Wholesale Marketplace</h1></div></div>
        <div className="container" style={{ padding: '2rem 0' }}>
          <div className="featured-grid">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton-card"><div className="skeleton skeleton-img" /><div style={{ padding: '1rem' }}><div className="skeleton skeleton-line medium" /><div className="skeleton skeleton-line short" style={{ marginTop: '8px' }} /></div></div>)}</div>
        </div>
      </div>
    }>
      <RetailerProductsContent />
    </Suspense>
  );
}

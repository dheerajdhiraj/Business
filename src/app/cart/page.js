"use client";
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/Toast';

export default function Cart() {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const toast = useToast();

  useEffect(() => {
    try {
      const savedCart = JSON.parse(localStorage.getItem('cart')) || [];
      setCart(savedCart);
    } catch {
      setCart([]);
    }
  }, []);

  const updateQty = (id, delta) => {
    const next = cart.map(item => {
      if (item.id === id) {
        const q = Math.max(1, (parseInt(item.quantity) || 1) + delta);
        return { ...item, quantity: q };
      }
      return item;
    });
    setCart(next);
    localStorage.setItem('cart', JSON.stringify(next));
  };

  const removeItem = (id) => {
    const next = cart.filter(i => i.id !== id);
    setCart(next);
    localStorage.setItem('cart', JSON.stringify(next));
    toast.info('Item removed from cart');
  };

  const checkout = async () => {
    if (!user) {
      toast.error('Please login as a retailer to checkout');
      router.push('/retailer-login');
      return;
    }
    if (user.role !== 'retailer') {
      toast.error('Only retailers can place orders');
      return;
    }

    setLoading(true);
    try {
      // Group items by wholesaler
      const byWholesaler = cart.reduce((acc, item) => {
        const wid = item.wholesaler_id;
        if (!acc[wid]) acc[wid] = [];
        acc[wid].push(item);
        return acc;
      }, {});

      const responses = await Promise.all(
        Object.entries(byWholesaler).map(([wid, items]) =>
          fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ wholesalerId: wid, items }),
          })
        )
      );

      if (responses.every(r => r.ok)) {
        toast.success('🎉 Orders placed successfully! You can track them in your dashboard.');
        setCart([]);
        localStorage.removeItem('cart');
        router.push('/retailer-orders');
      } else {
        toast.error('Some orders failed. Please try again.');
      }
    } catch (e) {
      toast.error('Server error. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const subtotal = cart.reduce((a, i) => a + (parseFloat(i.price || 0) * (parseInt(i.quantity) || 1)), 0);
  const platformFee = subtotal > 0 ? 50 : 0;
  const total = subtotal + platformFee;

  if (authLoading) return (
    <div className="cart-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner"></div>
    </div>
  );

  return (
    <div className="cart-page">
      <div className="container">
        <div style={{ marginBottom: '3rem' }}>
          <span className="section-tag">Your Selection</span>
          <h1 style={{ fontSize: '2.5rem', marginTop: '0.5rem' }}>Shopping <span className="gradient-text">Basket</span></h1>
        </div>

        {cart.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '5rem 2rem', 
            background: 'white', 
            borderRadius: '32px', 
            boxShadow: 'var(--shadow-sm)',
            border: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
          }}>
            <img 
              src="/images/empty-cart.png" 
              alt="Empty Cart" 
              style={{ width: '280px', marginBottom: '2rem', filter: 'drop-shadow(0 20px 30px rgba(0,0,0,0.1))' }} 
            />
            <h2 style={{ fontSize: '1.75rem', color: 'var(--dark)', marginBottom: '0.75rem' }}>Your cart is empty</h2>
            <p style={{ color: 'var(--text-muted)', maxWidth: '400px', marginBottom: '2.5rem', lineHeight: '1.6' }}>
              Looks like you haven&apos;t added any wholesale products to your basket yet. Explore our marketplace for the best deals in Nepal.
            </p>
            <Link href="/retailer-products" className="cta-primary" style={{ padding: '1rem 3rem' }}>
              <i className="fas fa-shopping-bag" style={{ marginRight: '10px' }}></i> Start Shopping
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            {/* Left Side: Items */}
            <div className="cart-items">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', padding: '0 1rem' }}>
                <p style={{ color: 'var(--text-muted)', fontWeight: '600' }}>{cart.length} Items in your cart</p>
                <button 
                  onClick={() => { setCart([]); localStorage.removeItem('cart'); }}
                  style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: '600', cursor: 'pointer', fontSize: '0.9rem' }}
                >
                  Clear All
                </button>
              </div>

              {cart.map(item => (
                <div key={item.id} className="cart-item-card" style={{ padding: '1.5rem', borderRadius: '24px' }}>
                  <img src={item.image || '/images/placeholder.jpg'} alt={item.name} style={{ width: '110px', height: '110px', borderRadius: '16px' }} />
                  <div className="cart-item-info">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <span style={{ fontSize: '0.75rem', background: 'var(--light-bg)', color: 'var(--secondary)', padding: '2px 10px', borderRadius: '50px', fontWeight: '700', textTransform: 'uppercase', marginBottom: '6px', display: 'inline-block' }}>
                          {item.category || 'Product'}
                        </span>
                        <h4 style={{ fontSize: '1.15rem', marginBottom: '4px' }}>{item.name}</h4>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Wholesale from Vendor</p>
                      </div>
                      <button onClick={() => removeItem(item.id)} className="close-modal" style={{ margin: 0, width: '36px', height: '36px' }}>
                        <i className="fas fa-trash-alt" style={{ fontSize: '0.9rem' }}></i>
                      </button>
                    </div>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '1rem' }}>
                      <div className="qty-control">
                        <button className="qty-btn" onClick={() => updateQty(item.id, -1)} disabled={item.quantity <= 1}>-</button>
                        <span className="qty-val">{item.quantity}</span>
                        <button className="qty-btn" onClick={() => updateQty(item.id, 1)}>+</button>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>Unit Price: NPR {parseFloat(item.price).toFixed(0)}</p>
                        <p className="price" style={{ margin: 0, fontSize: '1.25rem' }}>NPR {(parseFloat(item.price) * item.quantity).toFixed(0)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <Link href="/retailer-products" style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--secondary)', fontWeight: '600', marginTop: '2rem', padding: '1rem' }}>
                <i className="fas fa-arrow-left"></i> Continue Shopping
              </Link>
            </div>

            {/* Right Side: Summary */}
            <div className="cart-summary-wrapper">
              <div className="cart-summary-card" style={{ 
                borderRadius: '32px', 
                background: 'rgba(255, 255, 255, 0.8)', 
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)'
              }}>
                <h3 style={{ border: 'none', marginBottom: '2rem' }}>Order Summary</h3>
                
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span style={{ color: 'var(--dark)', fontWeight: '600' }}>NPR {subtotal.toFixed(0)}</span>
                </div>
                <div className="summary-row">
                  <span>Platform Fee</span>
                  <span style={{ color: 'var(--dark)', fontWeight: '600' }}>NPR {platformFee}</span>
                </div>
                <div className="summary-row">
                  <span>Estimated Delivery</span>
                  <span style={{ color: 'var(--success)', fontWeight: '700' }}>FREE</span>
                </div>

                <div className="summary-row total" style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '2px dashed var(--border)' }}>
                  <span>Total Payable</span>
                  <span style={{ fontSize: '1.75rem', color: 'var(--primary)' }}>NPR {total.toFixed(0)}</span>
                </div>

                <div style={{ background: '#f8fafc', padding: '1.25rem', borderRadius: '20px', margin: '2rem 0', fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <i className="fas fa-shield-check" style={{ color: 'var(--success)', fontSize: '1.2rem', marginTop: '3px' }}></i>
                  <p style={{ margin: 0 }}>Secure B2B Transaction. All wholesalers are PAN verified. Real-time tracking enabled after order acceptance.</p>
                </div>

                <button 
                  className="cta-primary" 
                  style={{ width: '100%', padding: '1.25rem', borderRadius: '18px', fontSize: '1.1rem' }}
                  disabled={loading || cart.length === 0}
                  onClick={checkout}
                >
                  {loading ? (
                    <><i className="fas fa-spinner fa-spin"></i> Processing...</>
                  ) : (
                    <><i className="fas fa-rocket"></i> Place Orders</>
                  )}
                </button>

                <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <i className="fas fa-lock" style={{ marginRight: '6px' }}></i> 
                  By placing order, you agree to our Terms
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

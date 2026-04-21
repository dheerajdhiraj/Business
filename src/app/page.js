"use client";
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';

const DEALS = [
  { color: 'red', emoji: '🌾', badge: 'Flash Sale', title: 'Bulk Rice & Pulses', desc: 'Premium quality grains at factory price', discount: '50%', unit: 'off' },
  { color: 'blue', emoji: '📱', badge: 'Hot Deal', title: 'Electronic Accessories', desc: 'Mobile & computer accessories wholesale', discount: '30%', unit: 'off' },
  { color: 'green', emoji: '👗', badge: 'New Arrival', title: 'Premium Textiles', desc: 'Dhaka Topi, Sarees & ethnic wear', discount: 'Buy 2', unit: 'Get 1 Free' },
  { color: 'orange', emoji: '🏠', badge: 'Clearance', title: 'Home & Kitchen', desc: 'Cookware, utensils & storage items', discount: '40%', unit: 'off' },
  { color: 'purple', emoji: '📚', badge: 'School Season', title: 'Stationery Bundle', desc: 'Notebooks, pens & art supplies', discount: '25%', unit: 'off' },
  { color: 'red', emoji: '👶', badge: 'Top Pick', title: 'Baby Products', desc: 'Safe & certified baby essentials', discount: '35%', unit: 'off' },
  { color: 'blue', emoji: '🛒', badge: 'Combo Deal', title: 'Grocery Bundle', desc: 'Weekly essentials in bulk packs', discount: 'Save', unit: 'NPR 5000' },
  { color: 'green', emoji: '⚡', badge: 'Lightning', title: 'Electronics Sale', desc: 'LED lights, fans & home appliances', discount: '45%', unit: 'off' },
];

const CATEGORIES = [
  { name: 'Groceries', emoji: '🛒', cat: 'groceries' },
  { name: 'Electronics', emoji: '📱', cat: 'electronics' },
  { name: 'Clothing', emoji: '👗', cat: 'clothing' },
  { name: 'Home & Kitchen', emoji: '🏠', cat: 'home' },
  { name: 'Stationery', emoji: '📚', cat: 'stationery' },
  { name: 'Baby Products', emoji: '👶', cat: 'baby' },
];

export default function Home() {
  const { user, loading } = useAuth();
  const [count, setCount] = useState({ retailers: 0, wholesalers: 0, deliveries: 0 });

  // Animated number counter
  useEffect(() => {
    const targets = { retailers: 2500, wholesalers: 340, deliveries: 1200 };
    const duration = 2000;
    const steps = 60;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount({
        retailers: Math.floor(targets.retailers * eased),
        wholesalers: Math.floor(targets.wholesalers * eased),
        deliveries: Math.floor(targets.deliveries * eased),
      });
      if (step >= steps) clearInterval(timer);
    }, duration / steps);
    return () => clearInterval(timer);
  }, []);

  const dealsDuplicated = [...DEALS, ...DEALS]; // duplicate for seamless infinite scroll

  return (
    <main>
      {/* ===== HERO ===== */}
      <section className="hero">
        <div className="hero-bg-dots" />
        <div className="hero-content">
          <div className="hero-badge fade-in">
            <i className="fas fa-star"></i>
            Nepal's #1 B2B Wholesale Marketplace
          </div>
          <h1 className="fade-in delay-1">
            Buy Wholesale,<br />
            <span className="gradient-text">Sell Smarter</span>
          </h1>
          <p className="fade-in delay-2">
            Connecting verified wholesalers with retailers across Nepal. Browse thousands of products at factory prices with 10% auto-margin and real-time logistics.
          </p>
          <div className="hero-cta-group fade-in delay-3">
            <Link href="/retailer-products" className="cta-primary" style={{ padding: '1rem 2.5rem', fontSize: '1.05rem' }}>
              <i className="fas fa-shopping-bag"></i> Browse Marketplace
            </Link>
            {!user && !loading && (
              <Link href="/retailer-login" className="btn-ghost" style={{ padding: '1rem 2.5rem', fontSize: '1.05rem' }}>
                <i className="fas fa-store"></i> Retailer Sign Up
              </Link>
            )}
            {user && user.role === 'retailer' && (
              <Link href="/retailer-orders" className="btn-ghost" style={{ padding: '1rem 2.5rem', fontSize: '1.05rem' }}>
                <i className="fas fa-box"></i> My Orders
              </Link>
            )}
            {user && user.role === 'wholesaler' && (
              <Link href="/wholesaler-dashboard" className="btn-ghost" style={{ padding: '1rem 2.5rem', fontSize: '1.05rem' }}>
                <i className="fas fa-tachometer-alt"></i> Dashboard
              </Link>
            )}
          </div>

          <div className="hero-stats fade-in" style={{ animationDelay: '0.5s' }}>
            <div className="hero-stat">
              <div className="num">{count.retailers.toLocaleString()}<span>+</span></div>
              <p>Active Retailers</p>
            </div>
            <div className="hero-stat">
              <div className="num">{count.wholesalers}<span>+</span></div>
              <p>Verified Wholesalers</p>
            </div>
            <div className="hero-stat">
              <div className="num">{count.deliveries.toLocaleString()}<span>+</span></div>
              <p>Deliveries Completed</p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== ROLE PORTALS ===== */}
      <section className="role-cards-section">
        <div className="container">
          <div className="section-header text-center">
            <span className="section-tag">Who is it for?</span>
            <h2 className="section-title">One Platform, Three Portals</h2>
            <p className="section-sub" style={{ margin: '0 auto' }}>Whether you buy, sell, or deliver — My Business-Nepal has your back.</p>
          </div>

          <div className="role-cards-grid">
            {/* Retailer */}
            <div className="role-card retailer" onClick={() => window.location.href = user && user.role === 'retailer' ? '/retailer-orders' : '/retailer-login'} style={{ cursor: 'pointer' }}>
              <div className="role-icon"><i className="fas fa-store"></i></div>
              <h3>Retailers</h3>
              <p>Browse thousands of wholesale products, manage your orders, and track deliveries in real-time. Register in under 2 minutes.</p>
              <div className="card-link">
                {user && user.role === 'retailer' ? 'Go to Dashboard' : 'Shop Now'}
                <i className="fas fa-arrow-right"></i>
              </div>
              <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {['10% Auto-Margin', 'Live Tracking', 'Bulk Orders'].map(tag => (
                  <span key={tag} style={{ background: 'rgba(230,57,70,0.08)', color: 'var(--primary)', padding: '0.2rem 0.6rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '600' }}>{tag}</span>
                ))}
              </div>
            </div>

            {/* Wholesaler */}
            <div className="role-card wholesaler" onClick={() => window.location.href = user && user.role === 'wholesaler' ? '/wholesaler-dashboard' : '/wholesaler-login'} style={{ cursor: 'pointer' }}>
              <div className="role-icon"><i className="fas fa-warehouse"></i></div>
              <h3>Wholesalers</h3>
              <p>List your products, receive verified orders from retailers, and grow your distribution network across all of Nepal. Instant notifications.</p>
              <div className="card-link">
                {user && user.role === 'wholesaler' ? 'View Dashboard' : 'Register Business'}
                <i className="fas fa-arrow-right"></i>
              </div>
              <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {['Order Management', 'Stock Control', 'Analytics'].map(tag => (
                  <span key={tag} style={{ background: 'rgba(59,130,246,0.08)', color: '#3b82f6', padding: '0.2rem 0.6rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '600' }}>{tag}</span>
                ))}
              </div>
            </div>

            {/* Delivery */}
            <div className="role-card delivery" onClick={() => window.location.href = user && user.role === 'delivery' ? '/delivery-dashboard' : '/delivery-signup'} style={{ cursor: 'pointer' }}>
              <div className="role-icon"><i className="fas fa-motorcycle"></i></div>
              <h3>Delivery Partners</h3>
              <p>Earn competitive commissions on every delivery. Accept orders near you, navigate with live maps, and get paid instantly to your wallet.</p>
              <div className="card-link">
                {user && user.role === 'delivery' ? 'Go Online' : 'Join the Fleet'}
                <i className="fas fa-arrow-right"></i>
              </div>
              <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {['10% Commission', 'Live Map', 'Instant Wallet'].map(tag => (
                  <span key={tag} style={{ background: 'rgba(16,185,129,0.08)', color: '#10b981', padding: '0.2rem 0.6rem', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '600' }}>{tag}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CAMERA REEL — HOT DEALS ===== */}
      <section className="reel-section">
        <div className="reel-header">
          <span className="section-tag" style={{ color: '#ff8a8a' }}>🔥 Live Deals</span>
          <h2>Today's Hottest Offers</h2>
          <p>Exclusive wholesale deals — updated daily. Hover to pause.</p>
        </div>

        <div className="reel-strip">
          <div className="reel-track">
            {dealsDuplicated.map((deal, i) => (
              <div key={i} className={`deal-card ${deal.color}`}>
                <span className={`deal-badge ${deal.color}`}>{deal.badge}</span>
                <span className="deal-emoji">{deal.emoji}</span>
                <h4>{deal.title}</h4>
                <p>{deal.desc}</p>
                <div className="deal-discount">
                  {deal.discount} <span>{deal.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: '3rem', position: 'relative', zIndex: 2 }}>
          <Link href="/retailer-products" className="cta-primary" style={{ padding: '0.9rem 2.5rem' }}>
            <i className="fas fa-tags"></i> See All Deals
          </Link>
        </div>
      </section>

      {/* ===== CATEGORIES ===== */}
      <section className="categories-section">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span className="section-tag">Shop by</span>
              <h2 className="section-title" style={{ margin: 0 }}>Industry</h2>
            </div>
            <Link href="/retailer-products" style={{ color: 'var(--primary)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
              View all <i className="fas fa-arrow-right" style={{ fontSize: '0.85rem' }}></i>
            </Link>
          </div>

          <div className="cat-grid">
            {CATEGORIES.map(c => (
              <Link href={`/retailer-products?category=${c.cat}`} key={c.cat} className="cat-card">
                <span className="cat-icon">{c.emoji}</span>
                <h3>{c.name}</h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ===== DELIVERY PARTNER SECTION ===== */}
      <section className="delivery-section">
        <div className="container delivery-content">
          <div className="delivery-grid">
            <div className="delivery-text">
              <span className="section-tag" style={{ color: '#6ee7b7' }}>Earn on the Move</span>
              <h2>Join our Delivery Fleet<br /><span style={{ color: '#6ee7b7' }}>Earn More, Work Free</span></h2>
              <p>Become a vital link in Nepal's supply chain. Deliver bulk orders from wholesalers to retailers and earn a 10% commission on every successful delivery — paid directly to your digital wallet.</p>

              <div className="delivery-perks">
                {[
                  { icon: 'fa-map-marker-alt', text: 'Real-time GPS navigation & live order tracking' },
                  { icon: 'fa-wallet', text: 'Instant earnings credited to your digital wallet' },
                  { icon: 'fa-clock', text: 'Flexible hours — work when you want' },
                  { icon: 'fa-shield-alt', text: 'Secure, verified orders only' },
                ].map((p, i) => (
                  <div key={i} className="perk-item">
                    <div className="perk-icon"><i className={`fas ${p.icon}`}></i></div>
                    <span>{p.text}</span>
                  </div>
                ))}
              </div>

              <div className="cta-group">
                <Link href="/delivery-signup" className="cta-primary" style={{ padding: '1rem 2rem' }}>
                  <i className="fas fa-motorcycle"></i> Register as Partner
                </Link>
                <Link href="/delivery-login" className="btn-ghost" style={{ padding: '1rem 2rem' }}>
                  Partner Login
                </Link>
              </div>
            </div>

            <div className="delivery-image-wrapper">
              <img src="/images/delivery-hero.png" alt="Delivery Partner" style={{ minHeight: '350px', objectFit: 'cover' }} />
              <div className="earnings-card">
                <div className="amount">NPR 850+</div>
                <p>Average daily earnings</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== WHY US ===== */}
      <section className="why-section">
        <div className="container">
          <div className="why-grid">
            <div className="why-image">
              <img src="/images/business-deal.png" alt="Business Growth" />
              <div className="float-stat">
                <div className="big">2.5k+</div>
                <p>Active Retailers</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>growing every month</p>
              </div>
            </div>
            <div>
              <span className="section-tag">Why Choose Us</span>
              <h2 className="section-title" style={{ marginBottom: '2rem' }}>Bridging Wholesalers & Retailers Digitally</h2>
              <div className="trust-items">
                {[
                  { icon: 'fa-check-circle', title: 'Verified Wholesalers', desc: 'We only partner with registered and PAN-verified wholesale distributors across Nepal.' },
                  { icon: 'fa-route', title: 'Automated Logistics', desc: 'Real-time delivery tracking with live GPS routing for faster, more reliable fulfillment.' },
                  { icon: 'fa-hand-holding-usd', title: 'Transparent Pricing', desc: 'Flat 10% platform margin for retailers and 10% commission for delivery — no hidden fees.' },
                  { icon: 'fa-bell', title: 'Instant Notifications', desc: 'Get notified the moment an order is placed, accepted, or delivered to your door.' },
                ].map((item, i) => (
                  <div key={i} className="trust-item">
                    <div className="trust-check"><i className={`fas ${item.icon}`}></i></div>
                    <div>
                      <h4>{item.title}</h4>
                      <p>{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

    </main>
  );
}

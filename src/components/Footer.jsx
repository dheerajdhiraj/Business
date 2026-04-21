import Link from 'next/link';

const CATEGORIES = [
  { name: 'Groceries', cat: 'groceries' },
  { name: 'Electronics', cat: 'electronics' },
  { name: 'Clothing', cat: 'clothing' },
  { name: 'Home & Kitchen', cat: 'home' },
  { name: 'Stationery', cat: 'stationery' },
];

export default function Footer() {
  return (
    <footer>
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <h2>My Business-Nepal</h2>
            <p>Nepal's leading digital B2B marketplace. Empowering the retail ecosystem with modern tools, transparent pricing, and real-time logistics.</p>
            <div className="social-icons" style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem' }}>
              <a href="https://facebook.com" target="_blank" rel="noreferrer" className="social-icon" title="Facebook"><i className="fab fa-facebook-f"></i></a>
              <a href="https://twitter.com" target="_blank" rel="noreferrer" className="social-icon" title="Twitter"><i className="fab fa-twitter"></i></a>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="social-icon" title="Instagram"><i className="fab fa-instagram"></i></a>
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="social-icon" title="LinkedIn"><i className="fab fa-linkedin-in"></i></a>
            </div>
          </div>

          <div className="footer-col">
            <h4>Marketplace</h4>
            <ul>
              <li><Link href="/retailer-products">Browse Products</Link></li>
              <li><Link href="/retailer-login">Retailer Portal</Link></li>
              <li><Link href="/wholesaler-login">Wholesaler Portal</Link></li>
              <li><Link href="/delivery-signup">Delivery Partners</Link></li>
              <li><Link href="/cart">My Cart</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Categories</h4>
            <ul>
              {CATEGORIES.map(c => (
                <li key={c.cat}><Link href={`/retailer-products?category=${c.cat}`}>{c.name}</Link></li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4>Company</h4>
            <ul>
              <li><Link href="/">About Us</Link></li>
              <li><Link href="/">How It Works</Link></li>
              <li><Link href="/">Privacy Policy</Link></li>
              <li><Link href="/">Terms of Service</Link></li>
              <li><Link href="/">Contact Us</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2024 My Business-Nepal. All rights reserved. Made with ❤️ in Nepal.</p>
          <p>📍 Kathmandu, Nepal &nbsp;|&nbsp; 📞 +977-9800000000</p>
        </div>
      </div>
    </footer>
  );
}

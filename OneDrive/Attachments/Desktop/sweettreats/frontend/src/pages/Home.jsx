import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  FaArrowRight,
  FaChartBar,
  FaCreditCard,
  FaSearch,
  FaShoppingCart,
  FaStar,
  FaTruck,
} from 'react-icons/fa'
import { apiFetch } from '../api'
import ProductCard from '../components/ProductCard'

const CATEGORIES = [
  { name: 'Cakes', label: 'Cakes', image: '/images/cake-truffle.jpg' },
  { name: 'Pastries & Desserts', label: 'Pastries', image: '/images/pastry-cupcake.jpg' },
  { name: 'Cookies & Biscuits', label: 'Cookies', image: '/images/cookies-chocochip.jpg' },
  { name: 'Breads & Buns', label: 'Breads', image: '/images/bread-artisan.jpg' },
  { name: 'Sugar-Free Treats', label: 'Sugar-Free', image: '/images/pastry-cheesecake.jpg' },
]

const KEY_FEATURES = [
  { label: 'Add to Cart', icon: FaShoppingCart, to: '/cart' },
  { label: 'Secure Checkout', icon: FaCreditCard, to: '/checkout' },
  { label: 'Search & Filter', icon: FaSearch, to: '/products' },
  { label: 'Premium Cakes', icon: FaStar, to: '/products?is_premium=true' },
  { label: 'Seller Dashboard', icon: FaChartBar, to: '/seller' },
  { label: 'Track Orders', icon: FaTruck, to: '/orders' },
]

export default function Home({ user, onAddToCart }) {
  const [popular, setPopular] = useState([])

  useEffect(() => {
    let active = true
    const loadPopular = async () => {
      try {
        const res = await apiFetch('/api/products/?ordering=-rating&page_size=4')
        if (!active || !res.ok) return
        const data = await res.json()
        setPopular((data.results || []).map(p => ({ ...p, price: Number(p.price) })))
      } catch {
        // Ignore network errors on homepage preview
      }
    }
    loadPopular()
    return () => {
      active = false
    }
  }, [user])

  return (
    <div>
      {/* Hero Banner matching mockup */}
      <section className="hero-banner">
        <img
          src="/images/hero-cake.jpg"
          alt="Freshly baked chocolate drip cake topped with berries"
          className="hero-bg-img"
        />
        <div className="hero-overlay" />
        <div className="hero-content">
          <h1 className="hero-title">
            Life is Sweeter with <span className="script-accent">SweetTreats</span>
          </h1>
          <p className="hero-sub">
            Freshly Baked Cakes, Pastries, Cookies &amp; Artisan Breads — crafted daily for every celebration.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Link to="/products" className="btn btn-primary">
              Shop Now <FaArrowRight size={13} />
            </Link>
            {!user && (
              <Link to="/login" className="btn btn-secondary">
                Member Login
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Our Categories */}
      <section>
        <h2 className="section-heading">Our Categories</h2>
        <div className="categories-grid">
          {CATEGORIES.map(cat => (
            <Link
              key={cat.name}
              to={`/products?category=${encodeURIComponent(cat.name)}`}
              className="category-card"
            >
              <img src={cat.image} alt={cat.label} />
              <div className="category-card-title">{cat.label}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular Products */}
      {popular.length > 0 && (
        <section style={{ marginBottom: '2.75rem' }}>
          <h2 className="section-heading">Popular Products</h2>
          <div className="products-grid">
            {popular.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: '1.35rem' }}>
            <Link to="/products" className="btn btn-secondary">
              Explore All 54 Bakery Treats <FaArrowRight size={12} />
            </Link>
          </div>
        </section>
      )}

      {/* Key Features */}
      <section className="features-band">
        <h2 className="section-heading">Key Features</h2>
        <div className="features-grid">
          {KEY_FEATURES.map(feat => {
            const Icon = feat.icon
            return (
              <Link key={feat.label} to={feat.to} className="feature-item">
                <div className="feature-circle">
                  <Icon />
                </div>
                <span className="feature-label">{feat.label}</span>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}

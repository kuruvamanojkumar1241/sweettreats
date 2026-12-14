import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FaCrown, FaSearch } from 'react-icons/fa'
import { BeatLoader } from 'react-spinners'
import { apiFetch } from '../api'
import ProductCard from '../components/ProductCard'

const CATEGORIES = [
  'Cakes',
  'Pastries & Desserts',
  'Cookies & Biscuits',
  'Breads & Buns',
  'Sugar-Free Treats',
]

const BRANDS = [
  'Cocoa Crumbs',
  'Crumb & Co',
  'Golden Crust',
  'Sugar & Whisk',
  'Velvet Oven',
]

export default function Products({ user, onAddToCart }) {
  const [searchParams] = useSearchParams()
  const initialCategory = searchParams.get('category') || ''

  const [premiumCakes, setPremiumCakes] = useState([])
  const [premiumLocked, setPremiumLocked] = useState(false)
  const [premiumLoading, setPremiumLoading] = useState(true)

  const [products, setProducts] = useState([])
  const [count, setCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [category, setCategory] = useState(initialCategory)
  const [brand, setBrand] = useState('')
  const [rating, setRating] = useState('')
  const [ordering, setOrdering] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [submittedSearch, setSubmittedSearch] = useState('')

  useEffect(() => {
    setCategory(searchParams.get('category') || '')
    setPage(1)
  }, [searchParams])

  // Fetch Premium Cakes strip (6 items) — 401 when visitor / broken token
  useEffect(() => {
    let active = true
    const loadPremium = async () => {
      setPremiumLoading(true)
      try {
        const res = await apiFetch('/api/products/?is_premium=true&page_size=6')
        if (!active) return
        if (res.status === 401) {
          setPremiumLocked(true)
          setPremiumCakes([])
          return
        }
        if (res.ok) {
          const data = await res.json()
          setPremiumLocked(false)
          setPremiumCakes(
            (data.results || []).map(item => ({ ...item, price: Number(item.price) }))
          )
        }
      } catch {
        if (active) setPremiumCakes([])
      } finally {
        if (active) setPremiumLoading(false)
      }
    }
    loadPremium()
    return () => {
      active = false
    }
  }, [user])

  // Fetch main paginated product list
  useEffect(() => {
    let active = true
    const loadProducts = async () => {
      setLoading(true)
      setError('')
      const params = new URLSearchParams()
      params.set('page', String(page))
      if (category) params.set('category', category)
      if (brand) params.set('brand', brand)
      if (rating) params.set('rating', rating)
      if (ordering) params.set('ordering', ordering)
      if (submittedSearch) params.set('search', submittedSearch)

      try {
        const res = await apiFetch(`/api/products/?${params.toString()}`)
        if (!active) return
        if (!res.ok) {
          setError('Could not load products from the bakery.')
          setProducts([])
          return
        }
        const data = await res.json()
        setProducts((data.results || []).map(item => ({ ...item, price: Number(item.price) })))
        setCount(data.count || 0)
        setTotalPages(data.total_pages || 1)
      } catch {
        if (active) setError('Unable to connect to the bakery server.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadProducts()
    return () => {
      active = false
    }
  }, [page, category, brand, rating, ordering, submittedSearch, user])

  const handleSearchSubmit = e => {
    e.preventDefault()
    setPage(1)
    setSubmittedSearch(searchInput.trim())
  }

  const resetFilters = () => {
    setCategory('')
    setBrand('')
    setRating('')
    setOrdering('')
    setSearchInput('')
    setSubmittedSearch('')
    setPage(1)
  }

  return (
    <div>
      {/* Premium Cakes Strip */}
      <section className="premium-strip">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
              <FaCrown color="#b8860b" /> Members-Only Premium Cakes
            </h2>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>
              Small-batch signature celebration cakes crafted exclusively for logged-in members.
            </p>
          </div>
          {premiumLocked && (
            <Link to="/login" state={{ from: '/products' }} className="btn btn-primary btn-sm">
              Log in to Unlock
            </Link>
          )}
        </div>

        {premiumLoading ? (
          <div style={{ padding: '1.25rem 0' }}>
            <BeatLoader color="#8b3a2b" size={9} />
          </div>
        ) : premiumLocked ? (
          <div className="alert alert-info" style={{ marginTop: '0.9rem', marginBottom: 0 }}>
            Log in to unlock all 6 Premium Cakes! Visitors can still browse all 48 classic bakes below.
          </div>
        ) : (
          <div className="premium-grid">
            {premiumCakes.map(cake => (
              <ProductCard
                key={cake.id}
                product={cake}
                onAddToCart={onAddToCart}
                compact
              />
            ))}
          </div>
        )}
      </section>

      {/* Main Catalog Layout */}
      <div className="products-layout">
        {/* Filter Sidebar */}
        <aside className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
            <h3 style={{ margin: 0 }}>Filters</h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
              Reset
            </button>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              className="form-select"
              value={category}
              onChange={e => {
                setCategory(e.target.value)
                setPage(1)
              }}
            >
              <option value="">All Categories</option>
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="filter-brand">Bakery Brand</label>
            <select
              id="filter-brand"
              className="form-select"
              value={brand}
              onChange={e => {
                setBrand(e.target.value)
                setPage(1)
              }}
            >
              <option value="">All Brands</option>
              {BRANDS.map(b => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="filter-rating">Minimum Rating</label>
            <select
              id="filter-rating"
              className="form-select"
              value={rating}
              onChange={e => {
                setRating(e.target.value)
                setPage(1)
              }}
            >
              <option value="">Any Rating</option>
              <option value="4">4.0★ and above</option>
              <option value="4.5">4.5★ and above</option>
              <option value="4.8">4.8★ and above</option>
            </select>
          </div>
        </aside>

        {/* Results Column */}
        <div>
          <div
            className="panel"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.85rem',
              flexWrap: 'wrap',
              marginBottom: '1.15rem',
              padding: '0.95rem 1.15rem',
            }}
          >
            <form
              onSubmit={handleSearchSubmit}
              style={{ display: 'flex', gap: '0.5rem', flex: '1 1 260px' }}
            >
              <input
                type="text"
                className="form-input"
                placeholder="Search cakes, pastries, or brand (press Enter)..."
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                <FaSearch size={13} /> Search
              </button>
            </form>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <label htmlFor="sort-select" style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--muted)' }}>
                Sort:
              </label>
              <select
                id="sort-select"
                className="form-select"
                style={{ width: 'auto' }}
                value={ordering}
                onChange={e => {
                  setOrdering(e.target.value)
                  setPage(1)
                }}
              >
                <option value="">Default</option>
                <option value="price">Price: Low to High</option>
                <option value="-price">Price: High to Low</option>
                <option value="-rating">Top Rated</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: '0.9rem', fontSize: '0.9rem', color: 'var(--muted)' }}>
            Showing <strong>{count}</strong> {count === 1 ? 'treat' : 'treats'}
            {category ? ` in ${category}` : ''}
            {submittedSearch ? ` matching "${submittedSearch}"` : ''}
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <div className="loader-center">
              <BeatLoader color="#8b3a2b" />
            </div>
          ) : products.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
              <h3>No treats found</h3>
              <p style={{ color: 'var(--muted)', marginBottom: '1rem' }}>
                Try another category, clear your search, or reset filters.
              </p>
              <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              <div className="products-grid">
                {products.map(product => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={onAddToCart}
                  />
                ))}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '1rem',
                  marginTop: '1.75rem',
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

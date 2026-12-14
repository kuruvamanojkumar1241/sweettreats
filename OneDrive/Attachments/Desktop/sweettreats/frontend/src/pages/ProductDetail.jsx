import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { FaArrowLeft, FaCrown, FaLeaf, FaShoppingBag, FaStar } from 'react-icons/fa'
import { BeatLoader } from 'react-spinners'
import { apiFetch } from '../api'
import ProductCard from '../components/ProductCard'
import { FALLBACK_PRODUCT_IMAGE, formatPrice } from '../utils/errors'

export default function ProductDetail({ user, onAddToCart }) {
  const { id } = useParams()
  const [product, setProduct] = useState(null)
  const [similar, setSimilar] = useState([])
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [locked, setLocked] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const loadDetail = async () => {
      setLoading(true)
      setError('')
      setLocked(false)
      setQuantity(1)
      try {
        const res = await apiFetch(`/api/products/${id}/`)
        if (!active) return
        if (res.status === 401) {
          setLocked(true)
          setProduct(null)
          return
        }
        if (!res.ok) {
          setError('Product not found.')
          setProduct(null)
          return
        }
        const data = await res.json()
        const normalized = { ...data, price: Number(data.price) }
        setProduct(normalized)

        // Fetch similar items from same category
        const simRes = await apiFetch(
          `/api/products/?category=${encodeURIComponent(data.category)}&page_size=5`
        )
        if (active && simRes.ok) {
          const simData = await simRes.json()
          setSimilar(
            (simData.results || [])
              .filter(p => p.id !== normalized.id)
              .slice(0, 4)
              .map(p => ({ ...p, price: Number(p.price) }))
          )
        }
      } catch {
        if (active) setError('Unable to load product details.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadDetail()
    return () => {
      active = false
    }
  }, [id, user])

  if (loading) {
    return (
      <div className="loader-center">
        <BeatLoader color="#8b3a2b" />
      </div>
    )
  }

  if (locked) {
    return (
      <div className="panel" style={{ maxWidth: 520, margin: '2rem auto', textAlign: 'center' }}>
        <FaCrown size={32} color="#b8860b" />
        <h2 style={{ marginTop: '0.6rem' }}>Members-Only Premium Cake</h2>
        <p style={{ color: 'var(--muted)', marginBottom: '1.3rem' }}>
          This small-batch Premium Cake is reserved for logged-in SweetTreats members.
        </p>
        <Link to="/login" state={{ from: `/products/${id}` }} className="btn btn-primary">
          Log in to View
        </Link>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="panel" style={{ maxWidth: 520, margin: '2rem auto', textAlign: 'center' }}>
        <h2>{error || 'Product not found'}</h2>
        <Link to="/products" className="btn btn-secondary">
          Back to Menu
        </Link>
      </div>
    )
  }

  const isOutOfStock = product.availability === 'Out of Stock'

  return (
    <div>
      <Link
        to="/products"
        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--muted)', fontWeight: 600, marginBottom: '1rem' }}
      >
        <FaArrowLeft size={12} /> Back to Menu
      </Link>

      <div
        className="panel"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '2rem',
          alignItems: 'start',
        }}
      >
        <div style={{ borderRadius: 12, overflow: 'hidden', background: 'var(--surface-alt)' }}>
          <img
            src={product.imageUrl}
            alt={product.title}
            style={{ width: '100%', maxHeight: 400, objectFit: 'cover', display: 'block' }}
            onError={e => {
              e.currentTarget.src = FALLBACK_PRODUCT_IMAGE
            }}
          />
        </div>

        <div>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
            <span className="tag" style={{ background: 'var(--surface-alt)', color: 'var(--muted)' }}>
              {product.category}
            </span>
            {product.is_premium && (
              <span className="tag tag-premium">
                <FaCrown size={11} /> Premium Cake
              </span>
            )}
            {product.is_eggless && (
              <span className="tag tag-eggless">
                <FaLeaf size={11} /> Eggless
              </span>
            )}
          </div>

          <h1 style={{ fontSize: '1.9rem' }}>{product.title}</h1>
          <p style={{ color: 'var(--muted)', margin: '0.2rem 0 0.9rem' }}>
            Baked by <strong>{product.brand}</strong> · Weight: <strong>{product.weight}</strong>
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 700 }}>
              <FaStar color="#d97742" /> {Number(product.rating).toFixed(1)}
            </span>
            <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
              ({product.total_reviews} reviews)
            </span>
            <span>·</span>
            <span style={{ fontWeight: 600, color: isOutOfStock ? 'var(--danger)' : 'var(--eggless)' }}>
              {product.availability}
            </span>
          </div>

          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '1rem' }}>
            {formatPrice(product.price)}
          </div>

          <p style={{ lineHeight: 1.65, color: 'var(--text)', marginBottom: '1.5rem' }}>
            {product.description || 'Freshly baked in small batches with premium ingredients.'}
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 10 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ border: 'none', borderRadius: '10px 0 0 10px' }}
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                disabled={isOutOfStock}
              >
                -
              </button>
              <span style={{ padding: '0 1rem', fontWeight: 700 }}>{quantity}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ border: 'none', borderRadius: '0 10px 10px 0' }}
                onClick={() => setQuantity(q => q + 1)}
                disabled={isOutOfStock}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={isOutOfStock}
              onClick={() => onAddToCart(product.id, quantity)}
            >
              <FaShoppingBag size={14} /> ADD TO CART
            </button>
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <section style={{ marginTop: '2.25rem' }}>
          <h2>Similar {product.category}</h2>
          <div className="products-grid" style={{ marginTop: '1rem' }}>
            {similar.map(item => (
              <ProductCard key={item.id} product={item} onAddToCart={onAddToCart} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

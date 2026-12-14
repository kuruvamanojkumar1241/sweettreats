import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { FaArrowLeft } from 'react-icons/fa'
import { BeatLoader } from 'react-spinners'
import { apiFetch } from '../api'
import { getErrorMessage } from '../utils/errors'

const CATEGORIES = [
  'Cakes',
  'Pastries & Desserts',
  'Cookies & Biscuits',
  'Breads & Buns',
  'Sugar-Free Treats',
]

export default function SellerProductForm({ user, authLoading }) {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  const [form, setForm] = useState({
    title: '',
    brand: '',
    weight: '500 g',
    category: 'Cakes',
    price: '',
    imageUrl: '/images/cake-truffle.jpg',
    availability: 'In Stock',
    description: '',
    is_eggless: false,
    is_premium: false,
  })
  const [loading, setLoading] = useState(isEdit)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEdit || !user) return
    let active = true
    const loadProduct = async () => {
      setLoading(true)
      try {
        const res = await apiFetch(`/api/products/${id}/`)
        if (!active) return
        if (!res.ok) {
          setError('Could not load product for editing.')
          return
        }
        const data = await res.json()
        setForm({
          title: data.title || '',
          brand: data.brand || '',
          weight: data.weight || '',
          category: data.category || 'Cakes',
          price: String(data.price ?? ''),
          imageUrl: data.imageUrl || '',
          availability: data.availability || 'In Stock',
          description: data.description || '',
          is_eggless: Boolean(data.is_eggless),
          is_premium: Boolean(data.is_premium),
        })
      } catch {
        if (active) setError('Unable to reach server.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadProduct()
    return () => {
      active = false
    }
  }, [id, isEdit, user])

  if (authLoading) {
    return (
      <div className="loader-center">
        <BeatLoader color="#8b3a2b" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  const handleChange = e => {
    const { name, value, type, checked } = e.target
    setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    const payload = {
      title: form.title.trim(),
      brand: form.brand.trim(),
      weight: form.weight.trim(),
      category: form.category,
      price: form.price,
      imageUrl: form.imageUrl.trim(),
      availability: form.availability,
      description: form.description.trim(),
      is_eggless: form.is_eggless,
      is_premium: form.is_premium,
    }

    try {
      const res = await apiFetch(
        isEdit ? `/api/products/${id}/` : '/api/products/',
        {
          method: isEdit ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        }
      )
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(getErrorMessage(data, 'Could not save product.'))
        return
      }
      navigate('/seller/products')
    } catch {
      setError('Unable to reach server.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="loader-center">
        <BeatLoader color="#8b3a2b" />
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <Link
        to="/seller/products"
        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--muted)', fontWeight: 600, marginBottom: '1rem' }}
      >
        <FaArrowLeft size={12} /> Back to My Products
      </Link>

      <form onSubmit={handleSubmit} className="panel">
        <h1>{isEdit ? 'Edit Product' : 'Add New Product'}</h1>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label className="form-label" htmlFor="prod-title">Title</label>
          <input
            id="prod-title"
            name="title"
            className="form-input"
            value={form.title}
            onChange={handleChange}
            required
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="prod-brand">Brand</label>
            <input
              id="prod-brand"
              name="brand"
              className="form-input"
              value={form.brand}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="prod-weight">Weight</label>
            <input
              id="prod-weight"
              name="weight"
              className="form-input"
              placeholder="e.g. 500 g or 1 kg"
              value={form.weight}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="prod-category">Category</label>
            <select
              id="prod-category"
              name="category"
              className="form-select"
              value={form.category}
              onChange={handleChange}
            >
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="prod-price">Price (₹)</label>
            <input
              id="prod-price"
              name="price"
              type="number"
              step="0.01"
              min="1"
              className="form-input"
              value={form.price}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.85rem' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="prod-image">Image URL or Path</label>
            <input
              id="prod-image"
              name="imageUrl"
              type="text"
              className="form-input"
              value={form.imageUrl}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="prod-availability">Availability</label>
            <select
              id="prod-availability"
              name="availability"
              className="form-select"
              value={form.availability}
              onChange={handleChange}
            >
              <option value="In Stock">In Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="prod-desc">Description</label>
          <textarea
            id="prod-desc"
            name="description"
            rows={3}
            className="form-textarea"
            value={form.description}
            onChange={handleChange}
          />
        </div>

        <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
            <input
              type="checkbox"
              name="is_eggless"
              checked={form.is_eggless}
              onChange={handleChange}
            />
            Eggless
          </label>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
            <input
              type="checkbox"
              name="is_premium"
              checked={form.is_premium}
              onChange={handleChange}
            />
            Premium Cake (members only)
          </label>
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : 'Save'}
        </button>
      </form>
    </div>
  )
}

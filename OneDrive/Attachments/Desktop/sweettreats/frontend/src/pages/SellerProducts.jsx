import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { FaEdit, FaPlus, FaSearch, FaTrash } from 'react-icons/fa'
import { BeatLoader } from 'react-spinners'
import { apiFetch } from '../api'
import { FALLBACK_PRODUCT_IMAGE, formatPrice, getErrorMessage } from '../utils/errors'

export default function SellerProducts({ user, authLoading }) {
  const [products, setProducts] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [count, setCount] = useState(0)
  const [searchInput, setSearchInput] = useState('')
  const [submittedSearch, setSubmittedSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)
  const [error, setError] = useState('')

  const loadProducts = async (targetPage, targetSearch) => {
    setLoading(true)
    setForbidden(false)
    setError('')
    const params = new URLSearchParams()
    params.set('page', String(targetPage))
    if (targetSearch) params.set('search', targetSearch)

    try {
      const res = await apiFetch(`/api/seller/products/?${params.toString()}`)
      if (res.status === 403) {
        setForbidden(true)
        return
      }
      if (!res.ok) {
        setError('Could not load your products.')
        return
      }
      const data = await res.json()
      setProducts((data.results || []).map(p => ({ ...p, price: Number(p.price) })))
      setCount(data.count || 0)
      setTotalPages(data.total_pages || 1)
    } catch {
      setError('Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!user) return
    loadProducts(page, submittedSearch)
  }, [user, page, submittedSearch])

  if (authLoading) {
    return (
      <div className="loader-center">
        <BeatLoader color="#8b3a2b" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: '/seller/products' }} replace />
  }

  if (forbidden) {
    return (
      <div className="panel" style={{ maxWidth: 520, margin: '2rem auto', textAlign: 'center' }}>
        <h2>Seller Access Only (403)</h2>
        <p style={{ color: 'var(--muted)' }}>Only seller accounts can manage bakery listings.</p>
        <Link to="/products" className="btn btn-primary">
          Back to Menu
        </Link>
      </div>
    )
  }

  const handleDelete = async productId => {
    setError('')
    try {
      const res = await apiFetch(`/api/products/${productId}/`, { method: 'DELETE' })
      if (res.status === 204 || res.ok) {
        loadProducts(page, submittedSearch)
        return
      }
      const data = await res.json().catch(() => ({}))
      setError(getErrorMessage(data, 'Could not delete product.'))
    } catch {
      setError('Unable to reach server.')
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        <div>
          <h1 style={{ margin: 0 }}>My Products ({count})</h1>
          <p style={{ margin: '0.2rem 0 0', color: 'var(--muted)', fontSize: '0.9rem' }}>
            Add, edit, or remove treats from your bakery catalogue.
          </p>
        </div>
        <Link to="/seller/products/new" className="btn btn-primary">
          <FaPlus size={12} /> Add Product
        </Link>
      </div>

      <form
        className="panel"
        onSubmit={e => {
          e.preventDefault()
          setPage(1)
          setSubmittedSearch(searchInput.trim())
        }}
        style={{ display: 'flex', gap: '0.6rem', marginBottom: '1.25rem', padding: '0.9rem 1.1rem' }}
      >
        <input
          type="text"
          className="form-input"
          placeholder="Search your products by title, brand, or category..."
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">
          <FaSearch size={13} /> Search
        </button>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loader-center">
          <BeatLoader color="#8b3a2b" />
        </div>
      ) : products.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '2.25rem 1rem' }}>
          <h3>No products found</h3>
          <Link to="/seller/products/new" className="btn btn-primary" style={{ marginTop: '0.75rem' }}>
            Add Your First Product
          </Link>
        </div>
      ) : (
        <div className="panel">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Weight</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map(prod => (
                  <tr key={prod.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <img
                          src={prod.image_url}
                          alt={prod.title}
                          style={{ width: 46, height: 46, borderRadius: 8, objectFit: 'cover' }}
                          onError={e => {
                            e.currentTarget.src = FALLBACK_PRODUCT_IMAGE
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 700 }}>{prod.title}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                            {prod.brand}
                            {prod.is_eggless ? ' · Eggless' : ''}
                            {prod.is_premium ? ' · Premium' : ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{prod.category}</td>
                    <td>{prod.weight}</td>
                    <td><strong>{formatPrice(prod.price)}</strong></td>
                    <td>{prod.availability}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.45rem' }}>
                        <Link to={`/seller/products/${prod.id}/edit`} className="btn btn-secondary btn-sm">
                          <FaEdit size={12} /> Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(prod.id)}
                        >
                          <FaTrash size={12} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '1rem',
              marginTop: '1.25rem',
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
        </div>
      )}
    </div>
  )
}

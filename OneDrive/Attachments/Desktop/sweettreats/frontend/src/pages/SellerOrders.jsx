import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { BeatLoader } from 'react-spinners'
import { apiFetch } from '../api'
import StatusBadge from '../components/StatusBadge'
import { formatPrice, getErrorMessage } from '../utils/errors'

export default function SellerOrders({ user, authLoading }) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  const loadOrders = async () => {
    setLoading(true)
    setForbidden(false)
    setError('')
    try {
      const res = await apiFetch('/api/seller/orders/')
      if (res.status === 403) {
        setForbidden(true)
        return
      }
      if (!res.ok) {
        setError('Could not load seller orders.')
        return
      }
      const data = await res.json()
      setItems(Array.isArray(data) ? data : data.results || [])
    } catch {
      setError('Unable to reach server.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!user) return
    loadOrders()
  }, [user])

  if (authLoading) {
    return (
      <div className="loader-center">
        <BeatLoader color="#8b3a2b" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: '/seller/orders' }} replace />
  }

  if (forbidden) {
    return (
      <div className="panel" style={{ maxWidth: 520, margin: '2rem auto', textAlign: 'center' }}>
        <h2>Seller Access Only (403)</h2>
        <p style={{ color: 'var(--muted)' }}>Only seller accounts can view and fulfill order items.</p>
        <Link to="/products" className="btn btn-primary">
          Back to Menu
        </Link>
      </div>
    )
  }

  const handleAdvance = async item => {
    if (!item.next_status) return
    setUpdatingId(item.id)
    setError('')
    try {
      const res = await apiFetch(`/api/seller/orders/${item.id}/`, {
        method: 'PATCH',
        body: JSON.stringify({ status: item.next_status }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(getErrorMessage(data, 'Could not update item status.'))
        return
      }
      setItems(prev => prev.map(row => (row.id === item.id ? data : row)))
    } catch {
      setError('Unable to reach server.')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div>
      <h1>Seller Orders</h1>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>
        Advance each item row from <strong>placed</strong> → <strong>shipped</strong> → <strong>delivered</strong>.
      </p>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loader-center">
          <BeatLoader color="#8b3a2b" />
        </div>
      ) : items.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '2.25rem 1rem' }}>
          <h3>No order rows yet</h3>
          <p style={{ color: 'var(--muted)' }}>When customers order your treats, each line appears here.</p>
        </div>
      ) : (
        <div className="panel">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Product</th>
                  <th>Customer</th>
                  <th>Qty</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.order_number}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                        {new Date(item.created_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{item.product_title}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        {item.product_weight} · Occasion: {item.occasion}
                      </div>
                    </td>
                    <td>{item.customer_name}</td>
                    <td>{item.quantity}</td>
                    <td><strong>{formatPrice(item.amount)}</strong></td>
                    <td><StatusBadge status={item.status} /></td>
                    <td>
                      {item.next_status ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={updatingId === item.id}
                          onClick={() => handleAdvance(item)}
                        >
                          {updatingId === item.id
                            ? 'Updating...'
                            : item.next_status === 'shipped'
                            ? 'Mark Shipped'
                            : 'Mark Delivered'}
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>Complete</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

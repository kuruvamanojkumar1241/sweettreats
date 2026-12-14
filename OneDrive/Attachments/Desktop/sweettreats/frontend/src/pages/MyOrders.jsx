import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { BeatLoader } from 'react-spinners'
import { apiFetch } from '../api'
import StatusBadge from '../components/StatusBadge'
import { formatPrice } from '../utils/errors'

export default function MyOrders({ user, authLoading }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    let active = true
    const loadOrders = async () => {
      setLoading(true)
      try {
        const res = await apiFetch('/api/orders/')
        if (!active) return
        if (!res.ok) {
          setError('Could not load your orders.')
          return
        }
        const data = await res.json()
        setOrders(Array.isArray(data) ? data : data.results || [])
      } catch {
        if (active) setError('Unable to connect to the server.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadOrders()
    return () => {
      active = false
    }
  }, [user])

  if (authLoading) {
    return (
      <div className="loader-center">
        <BeatLoader color="#8b3a2b" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: '/orders' }} replace />
  }

  return (
    <div>
      <h1>My Orders</h1>
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loader-center">
          <BeatLoader color="#8b3a2b" />
        </div>
      ) : orders.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '2.5rem 1rem', marginTop: '1rem' }}>
          <h3>No orders placed yet</h3>
          <p style={{ color: 'var(--muted)', marginBottom: '1.2rem' }}>
            Once you place an order, you can track every step here.
          </p>
          <Link to="/products" className="btn btn-primary">
            Explore Treats
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
          {orders.map(order => (
            <div
              key={order.id}
              className="panel"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.25rem' }}>
                  <strong style={{ fontSize: '1.05rem' }}>{order.order_number}</strong>
                  <StatusBadge status={order.status} />
                </div>
                <div style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
                  Placed on {new Date(order.created_at).toLocaleDateString()} · {order.item_count}{' '}
                  {order.item_count === 1 ? 'item' : 'items'} · Occasion: {order.occasion}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <strong style={{ fontSize: '1.1rem', color: 'var(--primary)' }}>
                  {formatPrice(order.total_price)}
                </strong>
                <Link to={`/orders/${order.id}`} className="btn btn-secondary btn-sm">
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

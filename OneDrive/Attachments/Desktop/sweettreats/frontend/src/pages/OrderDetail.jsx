import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router'
import { FaArrowLeft, FaCheckCircle } from 'react-icons/fa'
import { BeatLoader } from 'react-spinners'
import { apiFetch } from '../api'
import StatusBadge from '../components/StatusBadge'
import { FALLBACK_PRODUCT_IMAGE, formatPrice, getErrorMessage } from '../utils/errors'

export default function OrderDetail({ user, authLoading }) {
  const { id } = useParams()
  const location = useLocation()
  const justPlaced = Boolean(location.state?.justPlaced)
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => {
    if (!user) return
    let active = true
    const loadOrder = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await apiFetch(`/api/orders/${id}/`)
        if (!active) return
        if (!res.ok) {
          setError('Order not found.')
          return
        }
        const data = await res.json()
        setOrder(data)
      } catch {
        if (active) setError('Unable to load order details.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadOrder()
    return () => {
      active = false
    }
  }, [id, user])

  if (authLoading) {
    return (
      <div className="loader-center">
        <BeatLoader color="#8b3a2b" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: `/orders/${id}` }} replace />
  }

  const handleCancel = async () => {
    setCancelling(true)
    setError('')
    try {
      const res = await apiFetch(`/api/orders/${id}/cancel/`, { method: 'POST' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(getErrorMessage(data, 'Could not cancel order.'))
        return
      }
      setOrder(data)
    } catch {
      setError('Unable to reach server.')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) {
    return (
      <div className="loader-center">
        <BeatLoader color="#8b3a2b" />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="panel" style={{ maxWidth: 500, margin: '2rem auto', textAlign: 'center' }}>
        <h2>{error || 'Order not found'}</h2>
        <Link to="/orders" className="btn btn-secondary">
          Back to My Orders
        </Link>
      </div>
    )
  }

  const addr = order.address || {}

  return (
    <div>
      <Link
        to="/orders"
        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--muted)', fontWeight: 600, marginBottom: '1rem' }}
      >
        <FaArrowLeft size={12} /> Back to My Orders
      </Link>

      {justPlaced && (
        <div className="order-success-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <FaCheckCircle size={46} color="#1f7a4c" />
            <div>
              <h2 style={{ margin: 0, color: 'var(--maroon)' }}>Order Placed Successfully!</h2>
              <p style={{ margin: '0.2rem 0 0.7rem', color: 'var(--muted)' }}>
                Thank you for choosing SweetTreats ♥ Your treats are being prepared fresh.
              </p>
              <Link to="/orders" className="btn btn-primary btn-sm">
                View My Orders
              </Link>
            </div>
          </div>
          <img
            src="/images/pastry-cupcake.jpg"
            alt="SweetTreats celebration cupcake"
            style={{ width: 92, height: 92, borderRadius: 16, objectFit: 'cover' }}
          />
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <div className="panel" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <h1 style={{ margin: 0 }}>{order.order_number}</h1>
              <StatusBadge status={order.status} />
            </div>
            <p style={{ margin: '0.3rem 0 0', color: 'var(--muted)', fontSize: '0.9rem' }}>
              Placed on {new Date(order.created_at).toLocaleString()}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
            <strong style={{ fontSize: '1.35rem', color: 'var(--primary)' }}>
              {formatPrice(order.total_price)}
            </strong>
            {order.can_cancel && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={cancelling}
                onClick={handleCancel}
              >
                {cancelling ? 'Cancelling...' : 'Cancel Order'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '1.25rem',
          marginBottom: '1.25rem',
        }}
      >
        <div className="panel">
          <h3>Delivery Address</h3>
          <p style={{ margin: '0.4rem 0 0', lineHeight: 1.6 }}>
            <strong>{addr.full_name}</strong>
            <br />
            {addr.address}
            <br />
            {addr.city}, {addr.state} — {addr.pincode}
            <br />
            Phone: {addr.phone}
          </p>
        </div>

        <div className="panel">
          <h3>Payment & Occasion</h3>
          <p style={{ margin: '0.4rem 0 0', lineHeight: 1.7 }}>
            <strong>Method:</strong> {order.payment_method}
            <br />
            <strong>Payment Status:</strong> {order.is_paid ? 'Paid' : 'Pending (Pay on Delivery)'}
            <br />
            <strong>Occasion:</strong> {order.occasion}
          </p>
        </div>
      </div>

      <div className="panel">
        <h3>Ordered Treats</h3>
        <div className="table-wrap" style={{ marginTop: '0.75rem' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Weight</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Subtotal</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {(order.items || []).map(item => (
                <tr key={item.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <img
                        src={item.product_image_url}
                        alt={item.product_title}
                        style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover' }}
                        onError={e => {
                          e.currentTarget.src = FALLBACK_PRODUCT_IMAGE
                        }}
                      />
                      <div>
                        <div style={{ fontWeight: 600 }}>{item.product_title}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{item.product_brand}</div>
                      </div>
                    </div>
                  </td>
                  <td>{item.product_weight}</td>
                  <td>{formatPrice(item.price)}</td>
                  <td>{item.quantity}</td>
                  <td><strong>{formatPrice(Number(item.price) * item.quantity)}</strong></td>
                  <td><StatusBadge status={item.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

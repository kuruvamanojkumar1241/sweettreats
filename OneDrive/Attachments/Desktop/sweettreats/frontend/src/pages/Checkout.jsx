import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { BeatLoader } from 'react-spinners'
import { apiFetch } from '../api'
import { formatPrice, getErrorMessage } from '../utils/errors'

export default function Checkout({ user, authLoading, cart, refreshCart }) {
  const navigate = useNavigate()
  const [address, setAddress] = useState({
    full_name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  })
  const [paymentMethod, setPaymentMethod] = useState('COD')
  const [occasion, setOccasion] = useState('NONE')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (authLoading) {
    return (
      <div className="loader-center">
        <BeatLoader color="#8b3a2b" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: '/checkout' }} replace />
  }

  const items = cart.items || []

  if (items.length === 0) {
    return (
      <div className="panel" style={{ maxWidth: 500, margin: '2rem auto', textAlign: 'center' }}>
        <h2>Your cart is empty</h2>
        <p style={{ color: 'var(--muted)' }}>Add some treats before checking out.</p>
        <Link to="/products" className="btn btn-primary">
          Browse Menu
        </Link>
      </div>
    )
  }

  const handleAddressChange = e => {
    const { name, value } = e.target
    setAddress(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const response = await apiFetch('/api/orders/checkout/', {
        method: 'POST',
        body: JSON.stringify({
          payment_method: paymentMethod,
          occasion,
          address,
        }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(getErrorMessage(data, 'Could not place order.'))
        return
      }
      await refreshCart()
      navigate(`/orders/${data.id}`, { state: { justPlaced: true } })
    } catch {
      setError('Unable to reach the server. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <h1>Checkout</h1>
      {error && <div className="alert alert-error">{error}</div>}

      <form
        onSubmit={handleSubmit}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '1.5rem',
          alignItems: 'start',
          marginTop: '1rem',
        }}
      >
        <div className="panel">
          <h3>Delivery Address</h3>
          <div className="form-group">
            <label className="form-label" htmlFor="addr-name">Full Name</label>
            <input
              id="addr-name"
              name="full_name"
              className="form-input"
              value={address.full_name}
              onChange={handleAddressChange}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="addr-phone">Phone Number</label>
            <input
              id="addr-phone"
              name="phone"
              className="form-input"
              value={address.phone}
              onChange={handleAddressChange}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="addr-street">Street Address</label>
            <input
              id="addr-street"
              name="address"
              className="form-input"
              value={address.address}
              onChange={handleAddressChange}
              required
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="addr-city">City</label>
              <input
                id="addr-city"
                name="city"
                className="form-input"
                value={address.city}
                onChange={handleAddressChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="addr-state">State</label>
              <input
                id="addr-state"
                name="state"
                className="form-input"
                value={address.state}
                onChange={handleAddressChange}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="addr-pincode">Pincode</label>
            <input
              id="addr-pincode"
              name="pincode"
              className="form-input"
              value={address.pincode}
              onChange={handleAddressChange}
              required
            />
          </div>

          <h3 style={{ marginTop: '1.25rem' }}>Payment & Occasion</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="payment-method">Payment Method</label>
              <select
                id="payment-method"
                className="form-select"
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value)}
              >
                <option value="COD">Cash on Delivery (COD)</option>
                <option value="CARD">Card</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="occasion-select">Occasion</label>
              <select
                id="occasion-select"
                className="form-select"
                value={occasion}
                onChange={e => setOccasion(e.target.value)}
              >
                <option value="NONE">None</option>
                <option value="BIRTHDAY">Birthday</option>
                <option value="ANNIVERSARY">Anniversary</option>
              </select>
            </div>
          </div>
        </div>

        <div className="panel">
          <h3>In Your Cart</h3>
          <div style={{ margin: '0.75rem 0 1rem' }}>
            {items.map(item => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '0.5rem 0',
                  borderBottom: '1px solid var(--border)',
                  fontSize: '0.92rem',
                }}
              >
                <span>
                  {item.title} × {item.quantity}
                </span>
                <strong>{formatPrice(item.price * item.quantity)}</strong>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', marginBottom: '1.25rem' }}>
            <strong>Total</strong>
            <strong style={{ color: 'var(--primary)' }}>{formatPrice(cart.totalPrice)}</strong>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Placing Order...' : 'Place Order'}
          </button>
        </div>
      </form>
    </div>
  )
}

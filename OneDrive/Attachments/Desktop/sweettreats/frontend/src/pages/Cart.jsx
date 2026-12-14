import { Link, Navigate } from 'react-router'
import { FaShoppingCart, FaTrash } from 'react-icons/fa'
import { BeatLoader } from 'react-spinners'
import { FALLBACK_PRODUCT_IMAGE, formatPrice } from '../utils/errors'

export default function Cart({
  user,
  authLoading,
  cart,
  cartLoading,
  onUpdateQuantity,
  onRemoveItem,
}) {
  if (authLoading) {
    return (
      <div className="loader-center">
        <BeatLoader color="#8b3a2b" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: '/cart' }} replace />
  }

  if (cartLoading) {
    return (
      <div className="loader-center">
        <BeatLoader color="#8b3a2b" />
      </div>
    )
  }

  const items = cart.items || []

  return (
    <div>
      <h1>Your Bakery Cart</h1>

      {items.length === 0 ? (
        <div className="panel" style={{ textAlign: 'center', padding: '2.5rem 1rem', marginTop: '1rem' }}>
          <FaShoppingCart size={34} color="#705b50" />
          <h3 style={{ marginTop: '0.75rem' }}>Your cart is empty</h3>
          <p style={{ color: 'var(--muted)', marginBottom: '1.25rem' }}>
            Add fresh cakes, pastries, cookies, or artisan bread to get started.
          </p>
          <Link to="/products" className="btn btn-primary">
            Browse Menu
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.5rem',
            alignItems: 'start',
            marginTop: '1rem',
          }}
        >
          <div className="panel" style={{ gridColumn: 'span 2' }}>
            {items.map(item => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  padding: '0.9rem 0',
                  borderBottom: '1px solid var(--border)',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', minWidth: 220 }}>
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover' }}
                    onError={e => {
                      e.currentTarget.src = FALLBACK_PRODUCT_IMAGE
                    }}
                  />
                  <div>
                    <Link to={`/products/${item.productId}`} style={{ fontWeight: 700 }}>
                      {item.title}
                    </Link>
                    <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                      {item.brand} · {item.weight}
                    </div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--primary)' }}>
                      {formatPrice(item.price)}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ border: 'none' }}
                      onClick={() =>
                        item.quantity <= 1
                          ? onRemoveItem(item.id)
                          : onUpdateQuantity(item.id, item.quantity - 1)
                      }
                    >
                      -
                    </button>
                    <span style={{ padding: '0 0.75rem', fontWeight: 700 }}>{item.quantity}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ border: 'none' }}
                      onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>

                  <strong style={{ minWidth: 85, textAlign: 'right' }}>
                    {formatPrice(item.price * item.quantity)}
                  </strong>

                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Remove ${item.title}`}
                  >
                    <FaTrash size={12} /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="panel">
            <h3>Order Summary</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', margin: '0.85rem 0', color: 'var(--muted)' }}>
              <span>Total Items</span>
              <strong>{cart.totalItems}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.25rem', fontSize: '1.15rem' }}>
              <strong>Total</strong>
              <strong style={{ color: 'var(--primary)' }}>{formatPrice(cart.totalPrice)}</strong>
            </div>
            <Link to="/checkout" className="btn btn-primary" style={{ width: '100%' }}>
              Checkout
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

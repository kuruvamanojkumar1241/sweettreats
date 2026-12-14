import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { BeatLoader } from 'react-spinners'
import { apiFetch } from '../api'
import StatusBadge from '../components/StatusBadge'
import { formatPrice } from '../utils/errors'

export default function SellerDashboard({ user, authLoading }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    let active = true
    const loadDashboard = async () => {
      setLoading(true)
      setForbidden(false)
      setError('')
      try {
        const res = await apiFetch('/api/seller/dashboard/')
        if (!active) return
        if (res.status === 403) {
          setForbidden(true)
          return
        }
        if (!res.ok) {
          setError('Could not load dashboard metrics.')
          return
        }
        const json = await res.json()
        setData(json)
      } catch {
        if (active) setError('Unable to reach server.')
      } finally {
        if (active) setLoading(false)
      }
    }
    loadDashboard()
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
    return <Navigate to="/login" state={{ from: '/seller' }} replace />
  }

  if (loading) {
    return (
      <div className="loader-center">
        <BeatLoader color="#8b3a2b" />
      </div>
    )
  }

  if (forbidden) {
    return (
      <div className="panel" style={{ maxWidth: 520, margin: '2rem auto', textAlign: 'center' }}>
        <h2>Seller Access Only (403)</h2>
        <p style={{ color: 'var(--muted)' }}>
          Your account is registered as a customer. Log in with a seller account to manage products and view sales.
        </p>
        <Link to="/products" className="btn btn-primary">
          Back to Menu
        </Link>
      </div>
    )
  }

  if (error || !data) {
    return <div className="alert alert-error">{error || 'Dashboard unavailable.'}</div>
  }

  const dailySales = data.daily_sales || []
  const maxRevenue = Math.max(1, ...dailySales.map(d => Number(d.revenue || 0)))
  const itemsByStatus = data.items_by_status || {}

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        <h1 style={{ margin: 0 }}>Seller Dashboard</h1>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <Link to="/seller/products" className="btn btn-secondary btn-sm">
            Manage Products
          </Link>
          <Link to="/seller/orders" className="btn btn-primary btn-sm">
            Fulfill Orders
          </Link>
        </div>
      </div>

      {/* 4 Number Cards */}
      <div className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-label">Total Revenue</div>
          <div className="kpi-value">{formatPrice(data.total_revenue)}</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-label">Orders Received</div>
          <div className="kpi-value">{data.total_orders}</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-label">Items Sold</div>
          <div className="kpi-value">{data.total_items_sold}</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-label">Listed Products</div>
          <div className="kpi-value">{data.total_products}</div>
        </div>
      </div>

      {/* Still To Ship Strip */}
      <div
        className="panel"
        style={{
          background: '#fff8eb',
          borderColor: '#edd2a8',
          marginBottom: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ margin: 0 }}>
              Still to Ship ({data.still_to_ship_count || 0})
            </h3>
            <p style={{ margin: '0.2rem 0 0', color: 'var(--muted)', fontSize: '0.9rem' }}>
              {(data.still_to_ship_count || 0) === 0
                ? 'All caught up! No pending items waiting to ship.'
                : 'These freshly placed treats are waiting to be dispatched.'}
            </p>
          </div>
          <Link to="/seller/orders" className="btn btn-primary btn-sm">
            Go to Seller Orders
          </Link>
        </div>

        {(data.still_to_ship || []).length > 0 && (
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.9rem' }}>
            {data.still_to_ship.map(item => (
              <div
                key={item.id}
                style={{
                  background: '#fff',
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  padding: '0.55rem 0.85rem',
                  fontSize: '0.86rem',
                }}
              >
                <strong>{item.order_number}</strong> · {item.product_title} × {item.quantity}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 7-Bar Chart */}
      <div className="panel" style={{ marginBottom: '1.5rem' }}>
        <h3>Last 7 Days Sales</h3>
        <div className="bar-chart">
          {dailySales.map(day => {
            const pct = Math.round((Number(day.revenue || 0) / maxRevenue) * 140)
            return (
              <div key={day.date} className="bar-col" title={`${day.label}: ${formatPrice(day.revenue)}`}>
                <span className="bar-value">
                  {Number(day.revenue) > 0 ? `₹${Math.round(Number(day.revenue))}` : '₹0'}
                </span>
                <div
                  className="bar-fill"
                  style={{ height: `${Math.max(8, pct)}px` }}
                />
                <span className="bar-label">{day.label}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Bottom Panels: Top Products & Items by Status */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1.25rem',
        }}
      >
        <div className="panel">
          <h3>Top Products</h3>
          {(data.top_products || []).length === 0 ? (
            <p style={{ color: 'var(--muted)' }}>No sales recorded yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.65rem', marginTop: '0.75rem' }}>
              {data.top_products.map(prod => (
                <div
                  key={prod.product_title}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingBottom: '0.55rem',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{prod.product_title}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                      {prod.units_sold} sold
                    </div>
                  </div>
                  <strong style={{ color: 'var(--primary)' }}>{formatPrice(prod.revenue)}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <h3>Items by Status</h3>
          <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.75rem' }}>
            {['placed', 'shipped', 'delivered', 'cancelled'].map(st => (
              <div
                key={st}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: '0.55rem',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <StatusBadge status={st} />
                <strong style={{ fontSize: '1.05rem' }}>{itemsByStatus[st] ?? 0}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

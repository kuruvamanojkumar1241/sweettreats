import { Link } from 'react-router'

export default function NotFound() {
  return (
    <div className="panel" style={{ maxWidth: 520, margin: '2.5rem auto', textAlign: 'center' }}>
      <h1 style={{ fontSize: '3rem', color: 'var(--primary)' }}>404</h1>
      <h2>Tray Not Found</h2>
      <p style={{ color: 'var(--muted)', marginBottom: '1.5rem' }}>
        We couldn't find the page you were looking for in our bakery.
      </p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
        <Link to="/" className="btn btn-secondary">
          Go Home
        </Link>
        <Link to="/products" className="btn btn-primary">
          Browse Menu
        </Link>
      </div>
    </div>
  )
}

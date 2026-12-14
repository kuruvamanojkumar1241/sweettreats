import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { FaBirthdayCake } from 'react-icons/fa'
import { apiFetch, parseJsonResponse, saveTokens } from '../api'
import { getErrorMessage } from '../utils/errors'

export default function Login({ onLoginSuccess }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const successMessage = location.state?.message

  const submitLogin = async (u, p) => {
    setError('')
    setSubmitting(true)
    try {
      const response = await apiFetch('/api/users/login/', {
        method: 'POST',
        body: JSON.stringify({ username: u, password: p }),
      })
      const { ok, data } = await parseJsonResponse(response)
      if (!ok) {
        setError(getErrorMessage(data, 'Invalid username or password.'))
        return
      }
      saveTokens({ access: data.access, refresh: data.refresh })
      await onLoginSuccess()
      const redirectTo = location.state?.from || '/products'
      navigate(redirectTo)
    } catch {
      setError('Unable to reach the server. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmit = e => {
    e.preventDefault()
    submitLogin(username.trim(), password)
  }

  return (
    <div className="auth-split-card">
      <div className="auth-split-left">
        <FaBirthdayCake size={46} color="#ffd1e0" />
        <div className="script-brand">SweetTreats</div>
        <p style={{ margin: 0, fontStyle: 'italic', color: '#fbd6e2', fontSize: '1.05rem' }}>
          Sweet Moments... Always!
        </p>
        <p style={{ margin: '0.5rem 0 0', fontSize: '0.84rem', color: 'rgba(255,255,255,0.78)' }}>
          Unlock Premium Cakes, saved carts, and live order tracking.
        </p>
      </div>

      <div className="auth-split-right">
        <h2 style={{ textAlign: 'center', marginBottom: '0.35rem' }}>Login</h2>
        <p style={{ color: 'var(--muted)', textAlign: 'center', marginTop: 0, marginBottom: '1.2rem', fontSize: '0.9rem' }}>
          Sign in with your SweetTreats username
        </p>

        {successMessage && <div className="alert alert-success">{successMessage}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-username">Username</label>
            <input
              id="login-username"
              type="text"
              className="form-input"
              placeholder="e.g. Priya or Arjun"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div
          style={{
            marginTop: '1.15rem',
            paddingTop: '0.9rem',
            borderTop: '1px solid var(--border)',
            fontSize: '0.82rem',
            color: 'var(--muted)',
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: '0.45rem' }}>Quick Demo Fill:</div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setUsername('Priya')
                setPassword('secret123')
              }}
            >
              Priya (Seller)
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setUsername('Arjun')
                setPassword('secret123')
              }}
            >
              Arjun (Customer)
            </button>
          </div>
        </div>

        <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.88rem', color: 'var(--muted)' }}>
          Don&apos;t have an account?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>
            Register
          </Link>
        </p>
      </div>
    </div>
  )
}

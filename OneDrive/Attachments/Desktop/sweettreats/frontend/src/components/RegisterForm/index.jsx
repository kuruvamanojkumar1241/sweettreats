import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { FaBirthdayCake } from 'react-icons/fa'
import { apiFetch, parseJsonResponse } from '../../api'
import { getErrorMessage } from '../../utils/errors'

export default function RegisterForm() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    user_type: 'customer',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = e => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const response = await apiFetch('/api/users/register/', {
        method: 'POST',
        body: JSON.stringify({
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
          user_type: form.user_type,
        }),
      })
      const { ok, data } = await parseJsonResponse(response)
      if (!ok) {
        setError(getErrorMessage(data, 'Could not create account.'))
        return
      }
      navigate('/login', {
        state: { message: 'Account created! Please log in to continue.' },
      })
    } catch {
      setError('Unable to reach the server. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-split-card">
      <div className="auth-split-left">
        <FaBirthdayCake size={46} color="#ffd1e0" />
        <div className="script-brand">SweetTreats</div>
        <p style={{ margin: 0, fontStyle: 'italic', color: '#fbd6e2', fontSize: '1.05rem' }}>
          Bake Happiness, Share Sweetness
        </p>
        <p style={{ margin: '0.5rem 0 0', fontSize: '0.84rem', color: 'rgba(255,255,255,0.78)' }}>
          Join as a customer to enjoy Premium Cakes or as a baker to sell your own treats.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="auth-split-right">
        <h2 style={{ textAlign: 'center', marginBottom: '0.35rem' }}>Create Account</h2>
        <p style={{ color: 'var(--muted)', textAlign: 'center', marginTop: 0, marginBottom: '1.1rem', fontSize: '0.9rem' }}>
          Fresh bakes are a click away
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label className="form-label" htmlFor="reg-username">Username</label>
          <input
            id="reg-username"
            name="username"
            type="text"
            className="form-input"
            value={form.username}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="reg-email">Email (optional)</label>
          <input
            id="reg-email"
            name="email"
            type="email"
            className="form-input"
            value={form.email}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="reg-role">Account Type</label>
          <select
            id="reg-role"
            name="user_type"
            className="form-select"
            value={form.user_type}
            onChange={handleChange}
          >
            <option value="customer">Customer</option>
            <option value="seller">Seller</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="reg-password">Password</label>
          <input
            id="reg-password"
            name="password"
            type="password"
            className="form-input"
            value={form.password}
            onChange={handleChange}
            minLength={6}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
          <input
            id="reg-confirm"
            name="confirmPassword"
            type="password"
            className="form-input"
            value={form.confirmPassword}
            onChange={handleChange}
            minLength={6}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
          {submitting ? 'Creating Account...' : 'Create Account'}
        </button>

        <p style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.88rem', color: 'var(--muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>
            Log in
          </Link>
        </p>
      </form>
    </div>
  )
}

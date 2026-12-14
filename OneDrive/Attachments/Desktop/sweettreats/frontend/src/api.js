import Cookies from 'js-cookie'

const normalizeBaseUrl = value => {
  const trimmed = (value || '').trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) return trimmed
  return `https://${trimmed}`
}

export const BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL)
export const apiUrl = path => `${BASE_URL}${path}`

export const parseJsonResponse = async response => {
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    const isLocalHost =
      typeof window !== 'undefined' &&
      ['localhost', '127.0.0.1'].includes(window.location.hostname)
    if (!BASE_URL && !isLocalHost) {
      return {
        ok: false,
        data: {
          detail:
            'Backend API URL is not configured. Set VITE_API_BASE_URL to your Render backend URL and redeploy.',
        },
      }
    }
    return {
      ok: false,
      data: {
        detail: `Server returned an unexpected response (HTTP ${response.status}). Check VITE_API_BASE_URL and backend status.`,
      },
    }
  }
  const data = await response.json().catch(() => ({}))
  return { ok: response.ok, data }
}

const ACCESS_TOKEN_KEY = 'jwt_token'
const REFRESH_TOKEN_KEY = 'refresh_token'

export const getAccessToken = () => Cookies.get(ACCESS_TOKEN_KEY)
export const getRefreshToken = () => Cookies.get(REFRESH_TOKEN_KEY)

export const saveTokens = ({ access, refresh }) => {
  Cookies.set(ACCESS_TOKEN_KEY, access, { expires: 30 })
  Cookies.set(REFRESH_TOKEN_KEY, refresh, { expires: 30 })
}

export const clearTokens = () => {
  Cookies.remove(ACCESS_TOKEN_KEY)
  Cookies.remove(REFRESH_TOKEN_KEY)
}

export const apiFetch = (path, options = {}) => {
  const token = getAccessToken()
  const headers = { 'Content-Type': 'application/json', ...options.headers }
  if (token !== undefined) {
    headers.Authorization = `Bearer ${token}`
  }
  return fetch(apiUrl(path), { ...options, headers })
}

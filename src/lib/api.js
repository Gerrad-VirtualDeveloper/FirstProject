/**
 * Secure API client for the private authentication backend.
 *
 * Security features:
 * - Access tokens stored in-memory only (not localStorage)
 * - CSRF token fetched on init, sent as header on state-changing requests
 * - Automatic token refresh on 401 responses
 * - Credentials: 'include' for HttpOnly refresh token cookies
 */

const API_BASE = ''

let accessToken = null
let csrfToken = null
let refreshPromise = null

export function getAccessToken() {
  return accessToken
}

export function setAccessToken(token) {
  accessToken = token
}

export function clearAccessToken() {
  accessToken = null
}

export function getCsrfToken() {
  return csrfToken
}

export function setCsrfToken(token) {
  csrfToken = token
}

/**
 * Fetch a CSRF token from the server on app init.
 */
export async function fetchCsrfToken() {
  try {
    const res = await fetch(`${API_BASE}/auth/csrf-token`, {
      credentials: 'include',
    })
    if (res.ok) {
      const data = await res.json()
      csrfToken = data.csrfToken
      return csrfToken
    }
  } catch (e) {
    console.warn('Failed to fetch CSRF token:', e)
  }
  return null
}

/**
 * Attempt to refresh the access token using the HttpOnly refresh token cookie.
 */
async function tryRefreshToken() {
  // Deduplicate concurrent refresh attempts
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: null }), // server reads from cookie
        credentials: 'include',
      })

      if (!res.ok) {
        accessToken = null
        return false
      }

      const data = await res.json()
      if (data.accessToken) {
        accessToken = data.accessToken
        return true
      }
      accessToken = null
      return false
    } catch {
      accessToken = null
      return false
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

/**
 * Core request function with CSRF, JWT, and auto-refresh.
 */
async function request(method, path, options = {}) {
  const url = `${API_BASE}${path}`
  const { body, noAuth } = options

  const headers = {
    'Content-Type': 'application/json',
  }

  // Add CSRF token for state-changing methods
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && csrfToken) {
    headers['X-CSRF-Token'] = csrfToken
  }

  // Add access token if available
  if (!noAuth && accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`
  }

  const fetchOptions = {
    method,
    headers,
    credentials: 'include',
  }

  if (body) {
    fetchOptions.body = JSON.stringify(body)
  }

  let response = await fetch(url, fetchOptions)

  // If 401, try refreshing the token
  if (response.status === 401 && !noAuth) {
    const refreshed = await tryRefreshToken()
    if (refreshed) {
      // Retry with new token
      headers['Authorization'] = `Bearer ${accessToken}`
      fetchOptions.headers = headers
      response = await fetch(url, fetchOptions)
    } else {
      clearAccessToken()
      throw new ApiError(401, { code: 'SESSION_EXPIRED', error: 'Session expired. Please log in again.' })
    }
  }

  // Parse response
  let data = null
  const contentType = response.headers.get('content-type')
  if (contentType && contentType.includes('application/json')) {
    data = await response.json()
  }

  if (!response.ok) {
    throw new ApiError(response.status, data || { code: 'UNKNOWN', error: response.statusText })
  }

  return data
}

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error || `Request failed with status ${status}`)
    this.status = status
    this.code = body?.code || 'UNKNOWN'
    this.body = body
  }
}

// ─── Auth API ──────────────────────────────────────────────

export const authApi = {
  login: (email, password) =>
    request('POST', '/auth/login', { body: { email, password } }),



  logout: (refreshToken) =>
    request('POST', '/auth/logout', { body: { refreshToken } }),

  refresh: () =>
    request('POST', '/auth/refresh', { noAuth: true }),

  forgotPassword: (email) =>
    request('POST', '/auth/forgot-password', { body: { email } }),

  resetPassword: (token, newPassword) =>
    request('POST', '/auth/reset-password', { body: { token, newPassword } }),

  getMe: () =>
    request('GET', '/auth/me'),

  getCsrfToken: () =>
    request('GET', '/auth/csrf-token'),

  getActivities: (params = {}) => {
    const query = new URLSearchParams()
    if (params.agentId) query.set('agentId', params.agentId)
    if (params.type) query.set('type', params.type)
    if (params.limit) query.set('limit', params.limit)
    const qs = query.toString()
    return request('GET', `/auth/activities${qs ? '?' + qs : ''}`)
  },
}

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { authApi, fetchCsrfToken, setAccessToken, clearAccessToken, getAccessToken } from '../lib/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const initRef = useRef(false)

  // Initialize: fetch CSRF token and try to restore session
  useEffect(() => {
    if (initRef.current) return
    initRef.current = true

    async function init() {
      try {
        // Get CSRF token first
        await fetchCsrfToken()

        // Try to restore session via refresh token
        try {
          const data = await authApi.refresh()
          if (data.accessToken) {
            setAccessToken(data.accessToken)
            // Fetch user info
            const meData = await authApi.getMe()
            setUser(meData.user)
          }
        } catch {
          // No valid session, that's fine
          clearAccessToken()
        }
      } catch (e) {
        console.warn('Auth init error:', e)
      } finally {
        setLoading(false)
      }
    }

    init()
  }, [])

  const login = useCallback(async (email, password) => {
    setError(null)
    setLoading(true)
    try {
      const data = await authApi.login(email, password)
      setAccessToken(data.accessToken)
      setUser(data.user)
      return data
    } catch (e) {
      setError(e)
      throw e
    } finally {
      setLoading(false)
    }
  }, [])

  const register = useCallback(async (email, password, name) => {
    setError(null)
    setLoading(true)
    try {
      const data = await authApi.register(email, password, name)
      setAccessToken(data.accessToken)
      setUser(data.user)
      return data
    } catch (e) {
      setError(e)
      throw e
    } finally {
      setLoading(false)
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Ignore logout errors
    }
    clearAccessToken()
    setUser(null)
    setError(null)
  }, [])

  const forgotPassword = useCallback(async (email) => {
    setError(null)
    try {
      const data = await authApi.forgotPassword(email)
      return data
    } catch (e) {
      setError(e)
      throw e
    }
  }, [])

  const resetPassword = useCallback(async (token, newPassword) => {
    setError(null)
    try {
      const data = await authApi.resetPassword(token, newPassword)
      return data
    } catch (e) {
      setError(e)
      throw e
    }
  }, [])

  const clearError = useCallback(() => setError(null), [])

  const value = {
    user,
    loading,
    error,
    login,
    register,
    logout,
    forgotPassword,
    resetPassword,
    clearError,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

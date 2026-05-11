import { useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import InputField from './InputField.jsx'
import PasswordStrengthIndicator from './PasswordStrengthIndicator.jsx'

function EnvelopeIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
    </svg>
  )
}

function LockIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
    </svg>
  )
}

export default function LoginForm() {
  const { login, error, clearError } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [lockoutInfo, setLockoutInfo] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')

  const validate = useCallback(() => {
    const errors = {}
    if (!email.trim()) errors.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Invalid email format'
    if (!password) errors.password = 'Password is required'
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }, [email, password])

  const handleSubmit = async (e) => {
    e.preventDefault()
    clearError()
    setLockoutInfo(null)
    setSuccessMessage('')

    if (!validate()) return

    setLoading(true)
    try {
      const data = await login(email, password)
      setSuccessMessage(`Welcome back${data.user?.name ? `, ${data.user.name}` : ''}!`)
      // Redirect happens via AuthContext -> ProtectedRoute
    } catch (err) {
      if (err.code === 'ACCOUNT_LOCKED') {
        setLockoutInfo({
          message: err.body?.error || 'Account locked due to too many failed attempts.',
          remainingMinutes: err.body?.remainingMinutes || 15,
        })
      } else if (err.code === 'INVALID_CREDENTIALS') {
        const remaining = err.body?.remainingAttempts
        if (remaining !== undefined && remaining > 0) {
          setFieldErrors({
            password: `Invalid credentials. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`,
          })
        } else {
          setFieldErrors({ password: 'Invalid email or password.' })
        }
      } else {
        setFieldErrors({ password: err.message || 'Login failed. Please try again.' })
      }
    } finally {
      setLoading(false)
    }
  }

  // Lockout banner
  if (lockoutInfo) {
    return (
      <div className="card p-8 sm:p-10 text-center space-y-6">
        <div className="mx-auto w-14 h-14 rounded-full bg-red-50 flex items-center justify-center">
          <svg className="w-7 h-7 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Account Locked</h3>
          <p className="mt-2 text-sm text-gray-600">{lockoutInfo.message}</p>
          <p className="mt-1 text-sm font-medium text-red-500">
            Try again in approximately {lockoutInfo.remainingMinutes} minute{lockoutInfo.remainingMinutes !== 1 ? 's' : ''}.
          </p>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
          <div
            className="h-full bg-red-500 rounded-full animate-pulse"
            style={{ width: `${Math.min(100, (lockoutInfo.remainingMinutes / 15) * 100)}%` }}
          />
        </div>
        <p className="text-xs text-gray-400">
          Too many failed login attempts. Your account has been temporarily locked for security.
        </p>
        <Link
          to="/forgot-password"
          className="text-sm font-medium text-primary-500 hover:text-primary-600 transition-colors"
        >
          Forgot your password?
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="card p-8 sm:p-10 space-y-6">
      {/* Success message */}
      {successMessage && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200">
          <svg className="w-5 h-5 text-emerald-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm text-emerald-700">{successMessage}</p>
        </div>
      )}

      {/* Email field */}
      <InputField
        label="Email"
        type="email"
        name="email"
        value={email}
        onChange={(e) => { setEmail(e.target.value); setFieldErrors((prev) => ({ ...prev, email: '' })) }}
        placeholder="you@example.com"
        autoComplete="email"
        icon={EnvelopeIcon}
        error={fieldErrors.email}
        disabled={loading}
      />

      {/* Password field */}
      <div>
        <InputField
          label="Password"
          type="password"
          name="password"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setFieldErrors((prev) => ({ ...prev, password: '' })) }}
          placeholder="Enter your password"
          autoComplete="current-password"
          icon={LockIcon}
          error={fieldErrors.password}
          disabled={loading}
        />
        <div className="mt-1 text-right">
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-primary-500 hover:text-primary-600 transition-colors"
          >
            Forgot password?
          </Link>
        </div>
      </div>

      {/* Submit button */}
      <button
        type="submit"
        disabled={loading}
        className="btn-primary flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Signing in...
          </>
        ) : (
          'Sign in'
        )}
      </button>

      {/* Register link */}
      <p className="text-center text-sm text-gray-500">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-medium text-primary-500 hover:text-primary-600 transition-colors">
          Create one
        </Link>
      </p>
    </form>
  )
}

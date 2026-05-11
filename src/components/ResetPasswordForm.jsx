import { useState, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import InputField from './InputField.jsx'
import PasswordStrengthIndicator from './PasswordStrengthIndicator.jsx'

function LockIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
    </svg>
  )
}

export default function ResetPasswordForm() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const { resetPassword, clearError } = useAuth()

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [success, setSuccess] = useState(false)

  const validate = useCallback(() => {
    const errors = {}
    if (!newPassword) errors.newPassword = 'Password is required'
    else if (newPassword.length < 8) errors.newPassword = 'Password must be at least 8 characters'
    if (newPassword !== confirmPassword) errors.confirmPassword = 'Passwords do not match'
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }, [newPassword, confirmPassword])

  const handleSubmit = async (e) => {
    e.preventDefault()
    clearError()
    setFieldErrors({})

    if (!token) {
      setFieldErrors({ newPassword: 'Invalid or missing reset token.' })
      return
    }

    if (!validate()) return

    setLoading(true)
    try {
      await resetPassword(token, newPassword)
      setSuccess(true)
    } catch (err) {
      if (err.code === 'INVALID_TOKEN' || err.code === 'TOKEN_USED' || err.code === 'TOKEN_EXPIRED') {
        setFieldErrors({ newPassword: err.body?.error || 'This reset link is invalid or has expired.' })
      } else {
        setFieldErrors({ newPassword: err.message || 'Password reset failed. Please try again.' })
      }
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="card p-8 sm:p-10 text-center space-y-6">
        <div className="mx-auto w-14 h-14 rounded-full bg-red-50 flex items-center justify-center">
          <svg className="w-7 h-7 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Invalid Reset Link</h3>
          <p className="mt-2 text-sm text-gray-600">
            This password reset link is missing or invalid. Please request a new one.
          </p>
        </div>
        <Link to="/forgot-password" className="btn-primary inline-block text-center">
          Request new link
        </Link>
      </div>
    )
  }

  if (success) {
    return (
      <div className="card p-8 sm:p-10 text-center space-y-6">
        <div className="mx-auto w-14 h-14 rounded-full bg-emerald-50 flex items-center justify-center">
          <svg className="w-7 h-7 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Password Reset Successful</h3>
          <p className="mt-2 text-sm text-gray-600">
            Your password has been updated. You can now sign in with your new password.
          </p>
        </div>
        <Link to="/login" className="btn-primary inline-block text-center">
          Sign in
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="card p-8 sm:p-10 space-y-5">
      <div className="text-center space-y-2">
        <div className="mx-auto w-12 h-12 rounded-full bg-primary-50 flex items-center justify-center">
          <svg className="w-6 h-6 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
          </svg>
        </div>
        <p className="text-sm text-gray-500">
          Choose a new password for your account.
        </p>
      </div>

      {/* New password */}
      <div>
        <InputField
          label="New password"
          type="password"
          name="newPassword"
          value={newPassword}
          onChange={(e) => { setNewPassword(e.target.value); setFieldErrors((prev) => ({ ...prev, newPassword: '' })) }}
          placeholder="Enter new password"
          autoComplete="new-password"
          icon={LockIcon}
          error={fieldErrors.newPassword}
          disabled={loading}
        />
        <PasswordStrengthIndicator password={newPassword} />
      </div>

      {/* Confirm password */}
      <InputField
        label="Confirm new password"
        type="password"
        name="confirmPassword"
        value={confirmPassword}
        onChange={(e) => { setConfirmPassword(e.target.value); setFieldErrors((prev) => ({ ...prev, confirmPassword: '' })) }}
        placeholder="Re-enter new password"
        autoComplete="new-password"
        error={fieldErrors.confirmPassword}
        disabled={loading}
      />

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
            Resetting...
          </>
        ) : (
          'Reset password'
        )}
      </button>

      <p className="text-center text-sm text-gray-500">
        <Link to="/login" className="font-medium text-primary-500 hover:text-primary-600 transition-colors">
          Back to sign in
        </Link>
      </p>
    </form>
  )
}

import { useMemo } from 'react'

function evaluateStrength(password) {
  let score = 0
  const checks = []

  if (password.length >= 8) { score += 1; checks.push('8+ characters') }
  if (password.length >= 12) { score += 1; checks.push('12+ characters') }
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) { score += 1; checks.push('Upper & lowercase') }
  if (/\d/.test(password)) { score += 1; checks.push('Number') }
  if (/[^a-zA-Z0-9]/.test(password)) { score += 1; checks.push('Special character') }

  let label, color, bgColor, widthPercent

  if (password.length === 0) {
    label = ''
    color = 'bg-gray-200'
    bgColor = 'bg-gray-200'
    widthPercent = 0
  } else if (score <= 1) {
    label = 'Weak'
    color = 'text-red-500'
    bgColor = 'bg-red-500'
    widthPercent = 20
  } else if (score <= 2) {
    label = 'Fair'
    color = 'text-amber-500'
    bgColor = 'bg-amber-500'
    widthPercent = 40
  } else if (score <= 3) {
    label = 'Good'
    color = 'text-emerald-500'
    bgColor = 'bg-emerald-500'
    widthPercent = 60
  } else if (score <= 4) {
    label = 'Strong'
    color = 'text-emerald-600'
    bgColor = 'bg-emerald-600'
    widthPercent = 80
  } else {
    label = 'Very strong'
    color = 'text-primary-500'
    bgColor = 'bg-primary-500'
    widthPercent = 100
  }

  return { score, label, color, bgColor, widthPercent, checks }
}

export default function PasswordStrengthIndicator({ password }) {
  const strength = useMemo(() => evaluateStrength(password || ''), [password])

  if (!password) return null

  return (
    <div className="mt-2 space-y-2">
      {/* Progress bar */}
      <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${strength.bgColor}`}
          style={{ width: `${strength.widthPercent}%` }}
        />
      </div>

      {/* Label */}
      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium ${strength.color}`}>
          {strength.label}
        </span>
        <span className="text-xs text-gray-400">
          {strength.score}/5
        </span>
      </div>

      {/* Requirements checklist */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        {[
          { label: '8+ characters', check: password.length >= 8 },
          { label: 'Uppercase & lowercase', check: /[a-z]/.test(password) && /[A-Z]/.test(password) },
          { label: 'Number', check: /\d/.test(password) },
          { label: 'Special character', check: /[^a-zA-Z0-9]/.test(password) },
        ].map((req) => (
          <div key={req.label} className="flex items-center gap-1.5">
            {req.check ? (
              <svg className="w-3 h-3 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-3 h-3 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
              </svg>
            )}
            <span className={`text-xs ${req.check ? 'text-gray-600' : 'text-gray-400'}`}>
              {req.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

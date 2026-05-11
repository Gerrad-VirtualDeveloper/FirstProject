import { useEffect, useRef } from 'react'

const AGENT_COLORS = {
  gerrad: { bg: 'bg-indigo-50', text: 'text-indigo-600', ring: 'ring-indigo-200', label: 'bg-indigo-100 text-indigo-700' },
  yara: { bg: 'bg-rose-50', text: 'text-rose-600', ring: 'ring-rose-200', label: 'bg-rose-100 text-rose-700' },
  iris: { bg: 'bg-emerald-50', text: 'text-emerald-600', ring: 'ring-emerald-200', label: 'bg-emerald-100 text-emerald-700' },
  system: { bg: 'bg-amber-50', text: 'text-amber-600', ring: 'ring-amber-200', label: 'bg-amber-100 text-amber-700' },
}

const TYPE_INFO = {
  chat_response: { label: 'Chat Response', icon: '💬', desc: 'Agent responded to a user message' },
  incoming_message: { label: 'Incoming Message', icon: '📨', desc: 'User sent a message to the agent' },
  system: { label: 'System Event', icon: '⚙️', desc: 'Automated system notification' },
}

function DetailRow({ label, children }) {
  return (
    <div className="flex items-start gap-4 py-3 border-b border-gray-50 last:border-0">
      <dt className="w-24 text-xs font-medium text-gray-400 flex-shrink-0 pt-0.5">{label}</dt>
      <dd className="text-sm text-gray-900 flex-1">{children}</dd>
    </div>
  )
}

export default function AgentActivityDetail({ activity, onClose }) {
  const overlayRef = useRef(null)

  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  if (!activity) return null

  const colors = AGENT_COLORS[activity.agentId] || AGENT_COLORS.system
  const typeInfo = TYPE_INFO[activity.type] || { label: activity.type, icon: '📄', desc: '' }
  const createdDate = new Date(activity.createdAt)

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24"
      onClick={(e) => { if (e.target === overlayRef.current) onClose() }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[80vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{typeInfo.icon}</span>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Activity Detail</h2>
              <p className="text-xs text-gray-400">{typeInfo.desc}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* Agent info */}
          <div className="flex items-center gap-4 mb-6 p-4 rounded-xl bg-gray-50">
            <div className={`w-12 h-12 rounded-full ${colors.bg} ${colors.text} flex items-center justify-center text-lg font-bold ring-2 ${colors.ring}`}>
              {(activity.agentName || '?')[0].toUpperCase()}
            </div>
            <div>
              <p className="text-base font-semibold text-gray-900">{activity.agentName}</p>
              <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${colors.label}`}>
                {typeInfo.label}
              </span>
            </div>
          </div>

          {/* Detail fields */}
          <dl className="space-y-0">
            <DetailRow label="Agent ID">
              <code className="text-xs bg-gray-100 px-2 py-0.5 rounded font-mono">{activity.agentId}</code>
            </DetailRow>
            <DetailRow label="Type">
              <span className="capitalize">{activity.type.replace('_', ' ')}</span>
            </DetailRow>
            <DetailRow label="Status">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                activity.status === 'sent' ? 'bg-emerald-50 text-emerald-600' :
                activity.status === 'pending' ? 'bg-amber-50 text-amber-600' :
                'bg-red-50 text-red-600'
              }`}>
                {activity.status.charAt(0).toUpperCase() + activity.status.slice(1)}
              </span>
            </DetailRow>
            {activity.sender && (
              <DetailRow label="From">{activity.sender}</DetailRow>
            )}
            {activity.recipient && (
              <DetailRow label="To">{activity.recipient}</DetailRow>
            )}
            <DetailRow label="Timestamp">
              <span className="text-gray-500">
                {createdDate.toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            </DetailRow>
            <DetailRow label="Activity ID">
              <code className="text-xs bg-gray-100 px-2 py-0.5 rounded font-mono break-all">{activity.id}</code>
            </DetailRow>
          </dl>

          {/* Content */}
          <div className="mt-6">
            <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">Content</h3>
            <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
              <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">{activity.content}</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

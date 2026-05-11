import { useState, useMemo } from 'react'

const AGENT_COLORS = {
  gerrad: { bg: 'bg-indigo-50', text: 'text-indigo-600', ring: 'ring-indigo-200' },
  yara: { bg: 'bg-rose-50', text: 'text-rose-600', ring: 'ring-rose-200' },
  iris: { bg: 'bg-emerald-50', text: 'text-emerald-600', ring: 'ring-emerald-200' },
  system: { bg: 'bg-amber-50', text: 'text-amber-600', ring: 'ring-amber-200' },
}

const TYPE_LABELS = {
  chat_response: { label: 'Chat Response', dot: 'bg-indigo-400' },
  incoming_message: { label: 'Incoming Message', dot: 'bg-emerald-400' },
  system: { label: 'System Event', dot: 'bg-amber-400' },
}

function AgentAvatar({ agentName, agentId, size = 'sm' }) {
  const colors = AGENT_COLORS[agentId] || AGENT_COLORS.system
  const sizeClasses = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm'
  const initial = (agentName || '?')[0].toUpperCase()

  return (
    <div className={`${sizeClasses} rounded-full ${colors.bg} ${colors.text} flex items-center justify-center font-semibold flex-shrink-0 ring-2 ${colors.ring}`}>
      {initial}
    </div>
  )
}

function TimeAgo({ timestamp }) {
  const date = new Date(timestamp)
  const now = new Date()
  const diffMs = now - date
  const diffMin = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  let label
  if (diffMin < 1) label = 'Just now'
  else if (diffMin < 60) label = `${diffMin}m ago`
  else if (diffHours < 24) label = `${diffHours}h ago`
  else if (diffDays < 7) label = `${diffDays}d ago`
  else label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  return (
    <time dateTime={timestamp} className="text-xs text-gray-400 whitespace-nowrap" title={date.toLocaleString()}>
      {label}
    </time>
  )
}

function StatusBadge({ status }) {
  const styles = {
    sent: 'bg-emerald-50 text-emerald-600 ring-emerald-200',
    pending: 'bg-amber-50 text-amber-600 ring-amber-200',
    failed: 'bg-red-50 text-red-600 ring-red-200',
  }
  const labels = { sent: 'Sent', pending: 'Pending', failed: 'Failed' }

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ring-1 ${styles[status] || styles.sent}`}>
      {labels[status] || status}
    </span>
  )
}

export default function AgentActivityFeed({ activities, onSelectActivity, selectedId }) {
  const [filterType, setFilterType] = useState('all')
  const [filterAgent, setFilterAgent] = useState('all')

  const agents = useMemo(() => {
    const set = new Set()
    activities.forEach(a => set.add(a.agentName))
    return ['all', ...Array.from(set)]
  }, [activities])

  const filtered = useMemo(() => {
    let result = activities
    if (filterType !== 'all') result = result.filter(a => a.type === filterType)
    if (filterAgent !== 'all') result = result.filter(a => a.agentName === filterAgent)
    return result
  }, [activities, filterType, filterAgent])

  return (
    <div className="flex flex-col h-full">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 px-6 py-4 border-b border-gray-100 bg-white sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-gray-500">Type:</label>
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="all">All Types</option>
            <option value="chat_response">Chat Responses</option>
            <option value="incoming_message">Incoming Messages</option>
            <option value="system">System Events</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-gray-500">Agent:</label>
          <select
            value={filterAgent}
            onChange={e => setFilterAgent(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            {agents.map(a => (
              <option key={a} value={a}>{a === 'all' ? 'All Agents' : a}</option>
            ))}
          </select>
        </div>
        <div className="text-xs text-gray-400 ml-auto">
          {filtered.length} of {activities.length} activities
        </div>
      </div>

      {/* Activity list */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <svg className="w-12 h-12 text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
            </svg>
            <p className="text-sm font-medium text-gray-500">No activities found</p>
            <p className="text-xs text-gray-400 mt-1">Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {filtered.map((activity) => {
              const typeInfo = TYPE_LABELS[activity.type] || { label: activity.type, dot: 'bg-gray-400' }
              const isSelected = selectedId === activity.id

              return (
                <button
                  key={activity.id}
                  onClick={() => onSelectActivity(activity)}
                  className={`w-full text-left px-6 py-4 hover:bg-gray-50 transition-colors ${
                    isSelected ? 'bg-indigo-50/50 ring-1 ring-indigo-100' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <AgentAvatar agentName={activity.agentName} agentId={activity.agentId} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-semibold text-gray-900">{activity.agentName}</span>
                        <span className={`w-1.5 h-1.5 rounded-full ${typeInfo.dot}`} />
                        <span className="text-xs text-gray-400">{typeInfo.label}</span>
                        <TimeAgo timestamp={activity.createdAt} />
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                        {activity.content}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        {activity.recipient && (
                          <span className="text-xs text-gray-400">
                            To: <span className="font-medium text-gray-500">{activity.recipient}</span>
                          </span>
                        )}
                        <StatusBadge status={activity.status} />
                      </div>
                    </div>
                    <svg className="w-4 h-4 text-gray-300 flex-shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                    </svg>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

import { useState, useEffect, useCallback } from 'react'
import Sidebar from '../components/Sidebar.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const API_BASE = ''

function AgentIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
  )
}

function StatusBadge({ status }) {
  const map = {
    online: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    offline: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    busy: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    error: 'bg-red-50 text-red-700 ring-red-600/10',
  }
  const cls = map[status?.toLowerCase()] || 'bg-gray-50 text-gray-500 ring-gray-500/10'
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}>
      {status || 'unknown'}
    </span>
  )
}

function DotPulse({ color }) {
  const colors = {
    online: 'bg-emerald-400',
    offline: 'bg-gray-300',
    busy: 'bg-amber-400',
    error: 'bg-red-400',
  }
  const bg = colors[color] || 'bg-gray-300'
  return (
    <span className="relative flex h-2.5 w-2.5">
      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${bg}`} />
      <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${bg}`} />
    </span>
  )
}

export default function AgentManagementPage() {
  const { user } = useAuth()
  const [agents, setAgents] = useState([])
  const [statuses, setStatuses] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const token = localStorage.getItem('accessToken')
      const headers = { 'Content-Type': 'application/json' }
      if (token) headers['Authorization'] = `Bearer ${token}`

      const [agentsRes, statusesRes] = await Promise.all([
        fetch(`${API_BASE}/auth/agents`, { headers, credentials: 'include' }),
        fetch(`${API_BASE}/auth/agents/status`, { headers, credentials: 'include' }),
      ])

      if (!agentsRes.ok) {
        if (agentsRes.status === 401) {
          setError('Session expired. Please log in again.')
          return
        }
        throw new Error(`Failed to fetch agents: ${agentsRes.status}`)
      }

      const agentsData = await agentsRes.json()
      const agentsList = agentsData.agents || agentsData || []
      setAgents(agentsList)

      if (statusesRes.ok) {
        const statusesData = await statusesRes.json()
        const statusMap = {}
        const list = statusesData.statuses || statusesData || []
        list.forEach(s => {
          statusMap[s.agentId] = s.status
        })
        setStatuses(statusMap)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const filtered = agents.filter(a => {
    const matchSearch = search === '' ||
      (a.agentId || a.id || '').toLowerCase().includes(search.toLowerCase()) ||
      (a.agentName || a.name || '').toLowerCase().includes(search.toLowerCase())
    const agentStatus = statuses[a.agentId || a.id] || 'offline'
    const matchStatus = statusFilter === 'all' || agentStatus === statusFilter
    return matchSearch && matchStatus
  })

  const statusCounts = agents.reduce((acc, a) => {
    const s = statuses[a.agentId || a.id] || 'offline'
    acc[s] = (acc[s] || 0) + 1
    acc.total = (acc.total || 0) + 1
    return acc
  }, { total: 0 })

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      <Sidebar />

      <main className="flex-1 overflow-y-auto">
        {/* Page header */}
        <div className="bg-white border-b border-gray-100 px-6 py-5">
          <h1 className="text-2xl font-bold text-gray-900">Agent Management</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            View all registered agents and their current status.
          </p>
        </div>

        <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
          {/* Stats bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Total Agents', value: statusCounts.total || 0, color: 'bg-indigo-50 text-indigo-700' },
              { label: 'Online', value: statusCounts.online || 0, color: 'bg-emerald-50 text-emerald-700' },
              { label: 'Busy', value: statusCounts.busy || 0, color: 'bg-amber-50 text-amber-700' },
              { label: 'Offline', value: statusCounts.offline || 0, color: 'bg-gray-100 text-gray-600' },
            ].map(stat => (
              <div key={stat.label} className="bg-white rounded-xl shadow-sm border border-gray-100 px-5 py-4">
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className={`text-2xl font-bold mt-1 ${stat.color.split(' ')[1]}`}>{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input
                type="text"
                placeholder="Search agents by ID or name..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="all">All Statuses</option>
              <option value="online">Online</option>
              <option value="busy">Busy</option>
              <option value="offline">Offline</option>
              <option value="error">Error</option>
            </select>
            <button
              onClick={fetchData}
              disabled={loading}
              className="px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && agents.length === 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 px-6 py-16 text-center">
              <AgentIcon className="w-12 h-12 text-gray-300 mx-auto" />
              <h3 className="mt-4 text-lg font-semibold text-gray-900">No agents registered</h3>
              <p className="mt-1 text-sm text-gray-500">
                Agents will appear here once they register via the webhook endpoint.
              </p>
            </div>
          )}

          {/* Agent cards */}
          {!loading && !error && filtered.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map(agent => {
                const agentId = agent.agentId || agent.id
                const agentName = agent.agentName || agent.name || 'Unnamed Agent'
                const agentStatus = statuses[agentId] || 'offline'
                const agentType = agent.type || agent.agentType || '—'
                const registeredAt = agent.createdAt || agent.registeredAt

                return (
                  <div
                    key={agentId}
                    className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow p-5"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0">
                          <AgentIcon className="w-5 h-5 text-indigo-500" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-gray-900 truncate">{agentName}</h3>
                          <p className="text-xs text-gray-500 font-mono truncate">{agentId}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <DotPulse color={agentStatus} />
                        <StatusBadge status={agentStatus} />
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-50 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-gray-400">Type</p>
                        <p className="text-gray-700 font-medium mt-0.5">{agentType}</p>
                      </div>
                      <div>
                        <p className="text-gray-400">Registered</p>
                        <p className="text-gray-700 font-medium mt-0.5">
                          {registeredAt ? new Date(registeredAt).toLocaleDateString() : '—'}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* No results after filter */}
          {!loading && !error && agents.length > 0 && filtered.length === 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 px-6 py-12 text-center">
              <p className="text-gray-500">No agents match your filters.</p>
              <button
                onClick={() => { setSearch(''); setStatusFilter('all') }}
                className="mt-2 text-sm text-indigo-600 hover:text-indigo-500 font-medium"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

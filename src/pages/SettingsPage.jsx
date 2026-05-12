import { useState } from 'react'
import Sidebar from '../components/Sidebar.jsx'
import { useAuth } from '../context/AuthContext.jsx'

function CopyIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
    </svg>
  )
}

function CheckIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function LinkIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
    </svg>
  )
}

function ChevronDownIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  )
}

export default function SettingsPage() {
  const { user } = useAuth()
  const [copied, setCopied] = useState(false)
  const [schemaOpen, setSchemaOpen] = useState(false)

  const userUuid = user?.uuid || user?.id || '{useruuid}'
  const webhookBaseUrl = 'https://openapi.kevinmanuelsuhandi.com'
  const webhookUrl = `${webhookBaseUrl}/v1/${userUuid}/agentactivitylog`

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement('textarea')
      textarea.value = webhookUrl
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const jsonSchema = `{
  "agentId": "string (required)",
  "agentName": "string (optional)",
  "type": "string (required)",
  "content": "string (required)",
  "recipient": "string (optional)",
  "sender": "string (optional)",
  "status": "string (optional)"
}`

  const curlExample = `curl -X POST ${webhookUrl} \\
  -H "Content-Type: application/json" \\
  -d '{
    "agentId": "agent-001",
    "agentName": "My External System",
    "type": "incoming_message",
    "content": "Task completed successfully",
    "recipient": "gerrad",
    "sender": "external-service",
    "status": "received"
  }'`

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      <Sidebar />

      <main className="flex-1 overflow-y-auto">
        {/* Page header */}
        <div className="bg-white border-b border-gray-100 px-6 py-5">
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Manage webhook endpoints and integration settings.
          </p>
        </div>

        <div className="max-w-3xl mx-auto px-6 py-8 space-y-8">
          {/* Webhook Endpoint Card */}
          <section className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center flex-shrink-0">
                  <LinkIcon className="w-5 h-5 text-indigo-500" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Webhook Endpoint</h2>
                  <p className="text-sm text-gray-500">
                    External systems send agent activity data to this URL.
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 py-5 space-y-4">
              {/* URL display */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Endpoint URL
                </label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 block px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-sm font-mono text-gray-800 break-all select-all">
                    {webhookUrl}
                  </code>
                  <button
                    onClick={handleCopy}
                    className={`flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                      copied
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {copied ? (
                      <>
                        <CheckIcon className="w-4 h-4" />
                        Copied
                      </>
                    ) : (
                      <>
                        <CopyIcon className="w-4 h-4" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Method badge */}
              <div className="flex items-center gap-3 text-sm">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-green-50 text-green-700 font-medium text-xs">
                  POST
                </span>
                <span className="text-gray-500">Send agent activity data to this endpoint</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 font-medium text-xs">
                  GET
                </span>
                <span className="text-gray-500">Retrieve activity log for this workspace</span>
              </div>
            </div>
          </section>

          
          {/* Agent Management Webhook Card */}
          <section className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Agent Management</h2>
                  <p className="text-sm text-gray-500">
                    Register agents, update status, and query agent data.
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 py-5 space-y-4">
              {/* Base URL */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Base URL
                </label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 block px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-sm font-mono text-gray-800 break-all select-all">
                    {webhookBaseUrl}/webhook/v1/{userUuid}/agents
                  </code>
                  <button
                    onClick={async () => {
                      const url = `${webhookBaseUrl}/webhook/v1/${userUuid}/agents`
                      try {
                        await navigator.clipboard.writeText(url)
                      } catch {
                        const ta = document.createElement('textarea')
                        ta.value = url
                        ta.style.position = 'fixed'
                        ta.style.opacity = '0'
                        document.body.appendChild(ta)
                        ta.select()
                        document.execCommand('copy')
                        document.body.removeChild(ta)
                      }
                    }}
                    className="flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium rounded-lg bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    <CopyIcon className="w-4 h-4" />
                    Copy
                  </button>
                </div>
              </div>

              {/* Endpoints list */}
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-semibold text-gray-700">Endpoints</h3>

                <div className="flex items-start gap-3 text-sm p-3 bg-gray-50 rounded-lg">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-green-50 text-green-700 font-medium text-xs flex-shrink-0 mt-0.5">
                    POST
                  </span>
                  <div>
                    <code className="text-xs font-mono text-gray-700">/webhook/v1/&#123;uuid&#125;/agents</code>
                    <p className="text-gray-500 mt-0.5">Register or update an agent. Sends agentId, agentName, type, status.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-sm p-3 bg-gray-50 rounded-lg">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 font-medium text-xs flex-shrink-0 mt-0.5">
                    GET
                  </span>
                  <div>
                    <code className="text-xs font-mono text-gray-700">/webhook/v1/&#123;uuid&#125;/agents</code>
                    <p className="text-gray-500 mt-0.5">List all registered agents for this workspace.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-sm p-3 bg-gray-50 rounded-lg">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-green-50 text-green-700 font-medium text-xs flex-shrink-0 mt-0.5">
                    POST
                  </span>
                  <div>
                    <code className="text-xs font-mono text-gray-700">/webhook/v1/&#123;uuid&#125;/agents/&#123;agentId&#125;/status</code>
                    <p className="text-gray-500 mt-0.5">Update an agent's status (e.g. online, offline, busy).</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-sm p-3 bg-gray-50 rounded-lg">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 font-medium text-xs flex-shrink-0 mt-0.5">
                    GET
                  </span>
                  <div>
                    <code className="text-xs font-mono text-gray-700">/webhook/v1/&#123;uuid&#125;/agents/status</code>
                    <p className="text-gray-500 mt-0.5">Get status of all agents in this workspace.</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Agent Registration Schema Card */}
          <section className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Agent Registration Schema</h2>
                  <p className="text-sm text-gray-500">JSON payload for POST /agents and POST /agents/:agentId/status.</p>
                </div>
              </div>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
                <pre className="text-sm text-green-300 font-mono leading-relaxed">{`{
  "agentId": "string (required)",
  "agentName": "string (optional)",
  "type": "string (required)",
  "status": "string (optional)"
}`}</pre>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Field descriptions</h3>
                <dl className="grid grid-cols-1 gap-2 text-sm">
                  <div className="flex gap-2">
                    <dt className="font-mono text-indigo-600 flex-shrink-0">agentId</dt>
                    <dd className="text-gray-500">Unique identifier for the agent (e.g. "agent-001").</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-mono text-indigo-600 flex-shrink-0">agentName</dt>
                    <dd className="text-gray-500">Human-readable name. Defaults to "External System".</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-mono text-indigo-600 flex-shrink-0">type</dt>
                    <dd className="text-gray-500">Agent type: <code className="bg-gray-100 px-1 rounded text-xs">llm</code>, <code className="bg-gray-100 px-1 rounded text-xs">human</code>, <code className="bg-gray-100 px-1 rounded text-xs">tool</code>, <code className="bg-gray-100 px-1 rounded text-xs">external</code>.</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-mono text-indigo-600 flex-shrink-0">status</dt>
                    <dd className="text-gray-500">Current status: <code className="bg-gray-100 px-1 rounded text-xs">online</code>, <code className="bg-gray-100 px-1 rounded text-xs">offline</code>, <code className="bg-gray-100 px-1 rounded text-xs">busy</code>, <code className="bg-gray-100 px-1 rounded text-xs">error</code>.</dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          {/* Agent cURL Example */}
          <section className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 6.75v10.5a2.25 2.25 0 002.25 2.25zm.75-12h9v9h-9v-9z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Quick Test — Agent Management</h2>
                  <p className="text-sm text-gray-500">Register an agent and update its status.</p>
                </div>
              </div>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Register an agent</h3>
                <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-sm text-green-300 font-mono leading-relaxed whitespace-pre-wrap">{`curl -X POST ${webhookBaseUrl}/webhook/v1/${userUuid}/agents \\
  -H "Content-Type: application/json" \\
  -d '{
    "agentId": "agent-001",
    "agentName": "My LLM Agent",
    "type": "llm",
    "status": "online"
  }'`}</pre>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Update agent status</h3>
                <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-sm text-green-300 font-mono leading-relaxed whitespace-pre-wrap">{`curl -X POST ${webhookBaseUrl}/webhook/v1/${userUuid}/agents/agent-001/status \\
  -H "Content-Type: application/json" \\
  -d '{
    "status": "busy"
  }'`}</pre>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">List all agents</h3>
                <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-sm text-green-300 font-mono leading-relaxed whitespace-pre-wrap">{`curl ${webhookBaseUrl}/webhook/v1/${userUuid}/agents`}</pre>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Get all statuses</h3>
                <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-sm text-green-300 font-mono leading-relaxed whitespace-pre-wrap">{`curl ${webhookBaseUrl}/webhook/v1/${userUuid}/agents/status`}</pre>
                </div>
              </div>
            </div>
          </section>

{/* JSON Schema Card */}
          <section className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <button
              onClick={() => setSchemaOpen(!schemaOpen)}
              className="w-full px-6 py-5 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
                  </svg>
                </div>
                <div className="text-left">
                  <h2 className="text-lg font-semibold text-gray-900">Request Body Schema</h2>
                  <p className="text-sm text-gray-500">JSON payload format for POST requests.</p>
                </div>
              </div>
              <ChevronDownIcon className={`w-5 h-5 text-gray-400 transition-transform ${schemaOpen ? 'rotate-180' : ''}`} />
            </button>

            {schemaOpen && (
              <div className="px-6 pb-5 border-t border-gray-100">
                <div className="mt-4 bg-gray-900 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-sm text-green-300 font-mono leading-relaxed">{jsonSchema}</pre>
                </div>
                <div className="mt-4 space-y-2">
                  <h3 className="text-sm font-semibold text-gray-700">Field descriptions</h3>
                  <dl className="grid grid-cols-1 gap-2 text-sm">
                    <div className="flex gap-2">
                      <dt className="font-mono text-indigo-600 flex-shrink-0">agentId</dt>
                      <dd className="text-gray-500">Unique identifier of the external agent or system.</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="font-mono text-indigo-600 flex-shrink-0">agentName</dt>
                      <dd className="text-gray-500">Human-readable name. Defaults to "External System".</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="font-mono text-indigo-600 flex-shrink-0">type</dt>
                      <dd className="text-gray-500">Activity type: <code className="bg-gray-100 px-1 rounded text-xs">incoming_message</code>, <code className="bg-gray-100 px-1 rounded text-xs">task_complete</code>, <code className="bg-gray-100 px-1 rounded text-xs">log</code>, etc.</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="font-mono text-indigo-600 flex-shrink-0">content</dt>
                      <dd className="text-gray-500">The message or data payload.</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="font-mono text-indigo-600 flex-shrink-0">recipient</dt>
                      <dd className="text-gray-500">Who the activity is directed to (optional).</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="font-mono text-indigo-600 flex-shrink-0">sender</dt>
                      <dd className="text-gray-500">Who sent the activity (optional).</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="font-mono text-indigo-600 flex-shrink-0">status</dt>
                      <dd className="text-gray-500">Defaults to <code className="bg-gray-100 px-1 rounded text-xs">received</code>.</dd>
                    </div>
                  </dl>
                </div>
              </div>
            )}
          </section>

          {/* cURL Example Card */}
          <section className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V6.75a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 6.75v10.5a2.25 2.25 0 002.25 2.25zm.75-12h9v9h-9v-9z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Quick Test</h2>
                  <p className="text-sm text-gray-500">Use this cURL command to test your webhook endpoint.</p>
                </div>
              </div>
            </div>
            <div className="px-6 py-5">
              <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
                <pre className="text-sm text-green-300 font-mono leading-relaxed whitespace-pre-wrap">{curlExample}</pre>
              </div>
            </div>
          </section>

          {/* How it works */}
          <section className="bg-indigo-50 rounded-xl border border-indigo-100 p-6">
            <h3 className="text-sm font-semibold text-indigo-800 mb-2">How it works</h3>
            <ol className="space-y-2 text-sm text-indigo-700">
              <li className="flex gap-2">
                <span className="font-bold flex-shrink-0">1.</span>
                <span>External system sends a POST request to your webhook URL with the JSON payload.</span>
              </li>
              <li className="flex gap-2">
                <span className="font-bold flex-shrink-0">2.</span>
                <span>The server validates your workspace UUID and the required fields.</span>
              </li>
              <li className="flex gap-2">
                <span className="font-bold flex-shrink-0">3.</span>
                <span>Activity is stored and appears instantly in your <strong>Agent Activity Log</strong> page.</span>
              </li>
            </ol>
          </section>
        </div>
      </main>
    </div>
  )
}

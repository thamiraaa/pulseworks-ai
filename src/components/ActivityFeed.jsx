import { useEffect, useState } from 'react'
import { useSocket } from '../contexts/SocketContext'
import { api } from '../api/client'

const ACTIVITY_ICONS = {
  task_created: '✨',
  task_updated: '📝',
  task_deleted: '🗑️',
  task_status_changed: '🔄',
  user_joined: '👋',
  user_login: '🟢',
  user_logout: '🔴',
  chat_message: '💬',
  ai_summary_generated: '🤖',
}

const ACTIVITY_COLORS = {
  task_created: 'bg-green-50 border-green-200 text-green-700',
  task_updated: 'bg-blue-50 border-blue-200 text-blue-700',
  task_deleted: 'bg-red-50 border-red-200 text-red-700',
  task_status_changed: 'bg-purple-50 border-purple-200 text-purple-700',
  user_login: 'bg-emerald-50 border-emerald-200 text-emerald-700',
  user_logout: 'bg-gray-50 border-gray-200 text-gray-700',
  chat_message: 'bg-indigo-50 border-indigo-200 text-indigo-700',
  ai_summary_generated: 'bg-purple-50 border-purple-200 text-purple-700',
}

export default function ActivityFeed({ maxItems = 20 }) {
  const { activities: liveActivities, connected } = useSocket()
  const [historicalActivities, setHistoricalActivities] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void loadActivities()
  }, [])

  async function loadActivities() {
    try {
      const response = await api.get('/api/activity?limit=20')
      setHistoricalActivities(response.data)
    } catch (error) {
      console.error('Failed to load activities:', error)
    } finally {
      setLoading(false)
    }
  }

  // Merge live and historical activities, remove duplicates
  const allActivities = [
    ...liveActivities,
    ...historicalActivities.filter(
      (hist) => !liveActivities.find((live) => live._id === hist._id)
    ),
  ].slice(0, maxItems)

  function formatTime(timestamp) {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = Math.floor((now - date) / 1000)

    if (diff < 60) return 'just now'
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
    return date.toLocaleDateString()
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-gray-800">Live Activity Feed</h3>
          <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}`}></div>
        </div>
        <span className="text-xs text-gray-500">
          {connected ? 'Live' : 'Offline'}
        </span>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {allActivities.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <p className="text-sm">No activity yet</p>
            <p className="text-xs mt-1">Activities will appear here in real-time</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {allActivities.map((activity) => (
              <div
                key={activity._id}
                className="px-6 py-3 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-lg ${
                      ACTIVITY_COLORS[activity.type] || 'bg-gray-100'
                    }`}
                  >
                    {ACTIVITY_ICONS[activity.type] || '📌'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">
                          <span className="font-medium">{activity.userName}</span>
                          {activity.metadata?.message && (
                            <span className="text-gray-600 ml-1">
                              {activity.metadata.message.replace(activity.userName, '').trim()}
                            </span>
                          )}
                        </p>
                        {activity.metadata?.taskTitle && (
                          <p className="text-xs text-gray-500 mt-0.5 truncate">
                            Task: {activity.metadata.taskTitle}
                          </p>
                        )}
                      </div>
                      <span className="text-xs text-gray-400 shrink-0">
                        {formatTime(activity.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

import { useState, useEffect } from 'react'
import { aiApi } from '../api/ai'
import { useAuth } from '../contexts/AuthContext'

export default function AIStatsPanel() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const { isAdmin } = useAuth()

  useEffect(() => {
    if (isAdmin) {
      void loadStats()
    }
  }, [isAdmin])

  async function loadStats() {
    try {
      setLoading(true)
      const response = await aiApi.getStats()
      setStats(response.data)
    } catch (err) {
      setError(err.message || 'Failed to load stats')
    } finally {
      setLoading(false)
    }
  }

  if (!isAdmin) {
    return null
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4">
        <p className="text-sm text-red-600">{error}</p>
      </div>
    )
  }

  if (!stats) {
    return null
  }

  return (
    <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl border border-indigo-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          AI Usage Statistics
        </h3>
        <button
          onClick={loadStats}
          className="text-sm text-indigo-600 hover:text-indigo-800 transition-colors"
        >
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-xs text-gray-500 mb-1">Total Tasks</p>
          <p className="text-2xl font-bold text-gray-800">{stats.totalTasks}</p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-xs text-gray-500 mb-1">AI Summaries</p>
          <p className="text-2xl font-bold text-indigo-600">{stats.tasksWithSummary}</p>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <p className="text-xs text-gray-500 mb-1">Coverage</p>
          <p className="text-2xl font-bold text-purple-600">{stats.summaryPercentage}%</p>
        </div>
      </div>

      {stats.recentSummaries && stats.recentSummaries.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Recent AI Summaries</h4>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {stats.recentSummaries.map((task) => (
              <div key={task._id} className="bg-white rounded-lg p-3 border border-gray-200">
                <p className="text-sm font-medium text-gray-800 mb-1">{task.title}</p>
                <p className="text-xs text-gray-600">{task.aiSummary?.text}</p>
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(task.aiSummary?.generatedAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

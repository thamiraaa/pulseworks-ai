import { useState } from 'react'
import { aiApi } from '../api/ai'
import { useAuth } from '../contexts/AuthContext'

export default function AISummaryButton({ task, onSummaryGenerated }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showSummary, setShowSummary] = useState(false)
  const { isMember } = useAuth()

  // Only members and admins can generate summaries
  if (!isMember) {
    return null
  }

  async function handleGenerateSummary() {
    setLoading(true)
    setError(null)

    try {
      const response = await aiApi.summarizeTask(task._id)
      setShowSummary(true)
      
      if (onSummaryGenerated) {
        onSummaryGenerated(response.data.summary)
      }
    } catch (err) {
      setError(err.message || 'Failed to generate summary')
    } finally {
      setLoading(false)
    }
  }

  async function handleRemoveSummary() {
    try {
      await aiApi.removeSummary(task._id)
      setShowSummary(false)
      if (onSummaryGenerated) {
        onSummaryGenerated(null)
      }
    } catch (err) {
      setError(err.message || 'Failed to remove summary')
    }
  }

  return (
    <div className="mt-3">
      {!task.aiSummary && !showSummary ? (
        <button
          onClick={handleGenerateSummary}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-md hover:bg-indigo-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Generating...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              AI Summarize
            </>
          )}
        </button>
      ) : null}

      {(task.aiSummary || showSummary) && (
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-indigo-200 rounded-lg p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <svg className="w-4 h-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span className="text-xs font-semibold text-indigo-700">AI Summary</span>
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">{task.aiSummary?.text}</p>
              {task.aiSummary?.generatedAt && (
                <p className="text-xs text-gray-500 mt-2">
                  Generated {new Date(task.aiSummary.generatedAt).toLocaleString()}
                </p>
              )}
            </div>
            <button
              onClick={handleRemoveSummary}
              className="text-gray-400 hover:text-red-500 transition-colors"
              title="Remove summary"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-2">
          {error}
        </div>
      )}
    </div>
  )
}

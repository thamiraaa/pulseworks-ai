import { api } from './client'

/**
 * AI API functions for task summarization
 */

export const aiApi = {
  /**
   * Generate AI summary for a task
   * @param {string} taskId - Task ID
   * @returns {Promise<Object>} { success, message, data: { summary, usage } }
   */
  summarizeTask: (taskId) => api.post(`/api/ai/summarize/${taskId}`),

  /**
   * Get AI suggestions for task creation
   * @param {string} description - Task description
   * @returns {Promise<Object>} { success, data: { title, priority, estimatedTime } }
   */
  getSuggestions: (description) => api.post('/api/ai/suggest', { description }),

  /**
   * Generate summaries for multiple tasks (admin only)
   * @param {string[]} taskIds - Array of task IDs
   * @returns {Promise<Object>} { success, message, data: summaries[] }
   */
  batchSummarize: (taskIds) => api.post('/api/ai/batch-summarize', { taskIds }),

  /**
   * Remove AI summary from a task
   * @param {string} taskId - Task ID
   * @returns {Promise<Object>} { success, message }
   */
  removeSummary: (taskId) => api.delete(`/api/ai/summary/${taskId}`),

  /**
   * Get AI usage statistics (admin only)
   * @returns {Promise<Object>} { success, data: { totalTasks, tasksWithSummary, ... } }
   */
  getStats: () => api.get('/api/ai/stats'),
}

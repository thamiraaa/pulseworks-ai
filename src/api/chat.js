import { api } from './client'

/**
 * Chat API functions
 */

export const chatApi = {
  /**
   * Get all chat sessions
   * @returns {Promise<Object>} { success, data: sessions[] }
   */
  getSessions: () => api.get('/api/chat/sessions'),

  /**
   * Get specific chat session with messages
   * @param {string} sessionId - Session ID
   * @returns {Promise<Object>} { success, data: session }
   */
  getSession: (sessionId) => api.get(`/api/chat/sessions/${sessionId}`),

  /**
   * Create new chat session
   * @param {string} title - Optional title
   * @returns {Promise<Object>} { success, data: session }
   */
  createSession: (title = 'New Chat') => api.post('/api/chat/sessions', { title }),

  /**
   * Send message to AI
   * @param {string} sessionId - Session ID
   * @param {string} message - User message
   * @returns {Promise<Object>} { success, data: { userMessage, aiMessage, session } }
   */
  sendMessage: (sessionId, message) =>
    api.post(`/api/chat/sessions/${sessionId}/messages`, { message }),

  /**
   * Update chat session
   * @param {string} sessionId - Session ID
   * @param {Object} updates - { title }
   * @returns {Promise<Object>} { success, data: session }
   */
  updateSession: (sessionId, updates) => api.put(`/api/chat/sessions/${sessionId}`, updates),

  /**
   * Delete chat session
   * @param {string} sessionId - Session ID
   * @returns {Promise<Object>} { success, message }
   */
  deleteSession: (sessionId) => api.delete(`/api/chat/sessions/${sessionId}`),
}

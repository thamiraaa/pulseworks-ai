import { api } from './client'

/**
 * Authentication API functions
 */

export const authApi = {
  /**
   * Register a new user
   * @param {Object} userData - { name, email, password, role? }
   * @returns {Promise<Object>} { success, message, data: { user, token } }
   */
  register: (userData) => api.post('/api/auth/register', userData),

  /**
   * Login user
   * @param {string} email
   * @param {string} password
   * @returns {Promise<Object>} { success, message, data: { user, token } }
   */
  login: (email, password) => api.post('/api/auth/login', { email, password }),

  /**
   * Logout current user
   * @returns {Promise<Object>} { success, message }
   */
  logout: () => api.post('/api/auth/logout'),

  /**
   * Get current authenticated user
   * @returns {Promise<Object>} { success, data: user }
   */
  getCurrentUser: () => api.get('/api/auth/me'),

  /**
   * Update current user's profile
   * @param {Object} updates - { name }
   * @returns {Promise<Object>} { success, message, data: user }
   */
  updateProfile: (updates) => api.put('/api/auth/me', updates),

  /**
   * Change current user's password
   * @param {string} currentPassword
   * @param {string} newPassword
   * @returns {Promise<Object>} { success, message }
   */
  changePassword: (currentPassword, newPassword) =>
    api.put('/api/auth/change-password', { currentPassword, newPassword }),
}

/**
 * User management API functions (admin only)
 */
export const userApi = {
  /**
   * Get all users (admin only)
   * @returns {Promise<Object>} { success, data: users[] }
   */
  getAll: () => api.get('/api/users'),

  /**
   * Get user by ID
   * @param {string} id
   * @returns {Promise<Object>} { success, data: user }
   */
  getById: (id) => api.get(`/api/users/${id}`),

  /**
   * Create new user (admin only)
   * @param {Object} userData - { name, email, password, role }
   * @returns {Promise<Object>} { success, message, data: user }
   */
  create: (userData) => api.post('/api/users', userData),

  /**
   * Update user (admin only)
   * @param {string} id
   * @param {Object} updates - { name?, role?, email? }
   * @returns {Promise<Object>} { success, message, data: user }
   */
  update: (id, updates) => api.put(`/api/users/${id}`, updates),

  /**
   * Delete user (admin only)
   * @param {string} id
   * @returns {Promise<Object>} { success, message }
   */
  delete: (id) => api.delete(`/api/users/${id}`),
}

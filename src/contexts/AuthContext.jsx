import { createContext, useContext, useState, useEffect } from 'react'
import { authApi } from '../api/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Check if user is already logged in on mount
  useEffect(() => {
    void checkAuth()
  }, [])

  async function checkAuth() {
    try {
      const response = await authApi.getCurrentUser()
      setUser(response.data)
    } catch {
      // User is not logged in or token expired
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  async function register(userData) {
    setError(null)
    try {
      const response = await authApi.register(userData)
      setUser(response.data.user)
      setToken(response.data.token || null)
      return response
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  async function login(email, password) {
    setError(null)
    try {
      const response = await authApi.login(email, password)
      setUser(response.data.user)
      setToken(response.data.token || null)
      return response
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  async function logout() {
    setError(null)
    try {
      await authApi.logout()
      setUser(null)
      setToken(null)
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  async function updateProfile(updates) {
    setError(null)
    try {
      const response = await authApi.updateProfile(updates)
      setUser(response.data)
      return response
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  async function changePassword(currentPassword, newPassword) {
    setError(null)
    try {
      const response = await authApi.changePassword(currentPassword, newPassword)
      return response
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  const isAuthenticated = !!user
  const isAdmin = user?.role === 'admin'
  const isMember = user?.role === 'member' || user?.role === 'admin'

  const value = {
    user,
    token,
    loading,
    error,
    isAuthenticated,
    isAdmin,
    isMember,
    register,
    login,
    logout,
    updateProfile,
    changePassword,
    checkAuth,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

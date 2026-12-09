const jwt = require('jsonwebtoken')

const JWT_EXPIRES_IN = '7d'
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production')
}

function getJwtSecret() {
  return process.env.JWT_SECRET || 'pulseworks-dev-fallback-secret-change-in-production'
}

/**
 * Generate JWT token
 * @param {Object} payload - User data to encode in token
 * @returns {string} JWT token
 */
function generateToken(payload) {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN })
}

/**
 * Verify JWT token
 * @param {string} token - JWT token to verify
 * @returns {Object} Decoded token payload
 */
function verifyToken(token) {
  return jwt.verify(token, getJwtSecret())
}

/**
 * Set HTTP-only cookie with JWT token
 * @param {Object} res - Express response object
 * @param {string} token - JWT token to set in cookie
 */
function setAuthCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production'
  res.cookie('auth_token', token, {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'strict',
    maxAge: COOKIE_MAX_AGE,
  })
}

/**
 * Clear authentication cookie
 * @param {Object} res - Express response object
 */
function clearAuthCookie(res) {
  const secure = process.env.NODE_ENV === 'production'
  res.clearCookie('auth_token', {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'strict',
  })
}

module.exports = {
  generateToken,
  verifyToken,
  setAuthCookie,
  clearAuthCookie,
  COOKIE_MAX_AGE,
}

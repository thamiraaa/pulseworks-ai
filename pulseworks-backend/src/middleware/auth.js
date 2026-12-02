const { verifyToken } = require('../utils/jwt')
const User = require('../models/User')

/**
 * Authentication middleware - verifies JWT token from HTTP-only cookie
 * Attaches user object to req.user
 */
async function authenticate(req, res, next) {
  try {
    const token = req.cookies.auth_token

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please login.',
      })
    }

    // Verify token
    const decoded = verifyToken(token)

    // Fetch user from database
    const user = await User.findById(decoded.userId).select('-passwordHash')

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found. Please login again.',
      })
    }

    // Attach user to request object
    req.user = user
    next()
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. Please login again.',
      })
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please login again.',
      })
    }
    next(err)
  }
}

/**
 * Authorization middleware - checks if user has required role(s)
 * @param {...string} allowedRoles - Roles that are allowed to access the route
 * @returns {Function} Express middleware function
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      })
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions.',
      })
    }

    next()
  }
}

/**
 * Optional authentication middleware - attaches user if token exists, but doesn't require it
 */
async function optionalAuth(req, res, next) {
  try {
    const token = req.cookies.auth_token

    if (token) {
      const decoded = verifyToken(token)
      const user = await User.findById(decoded.userId).select('-passwordHash')
      if (user) {
        req.user = user
      }
    }
    next()
  } catch (err) {
    // Silently continue without user if token is invalid
    next()
  }
}

module.exports = {
  authenticate,
  authorize,
  optionalAuth,
}

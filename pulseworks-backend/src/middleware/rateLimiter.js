const rateLimit = require('express-rate-limit')

/**
 * Rate limiter for AI API endpoints
 * Limits requests per user to prevent abuse
 */
const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each user to 10 AI requests per 15 minutes
  message: {
    success: false,
    message: 'Too many AI requests. Please try again later.',
    retryAfter: '15 minutes',
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  // Use user ID as key if authenticated, otherwise use IP (with IPv6 fix)
  keyGenerator: (req) => {
    if (req.user) {
      return req.user._id.toString()
    }
    // Fix for IPv6 addresses
    const ip = req.ip || req.connection.remoteAddress || '127.0.0.1'
    return ip.replace(/^::ffff:/, '') // Remove IPv6 prefix
  },
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Too many AI requests from this user. Please try again after 15 minutes.',
      retryAfter: Math.ceil(req.rateLimit.resetTime / 1000),
    })
  },
})

/**
 * Stricter rate limiter for expensive operations
 */
const strictRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 requests per hour
  message: {
    success: false,
    message: 'Rate limit exceeded. Please try again later.',
  },
  keyGenerator: (req) => {
    if (req.user) {
      return req.user._id.toString()
    }
    const ip = req.ip || req.connection.remoteAddress || '127.0.0.1'
    return ip.replace(/^::ffff:/, '')
  },
})

/**
 * General API rate limiter
 */
const generalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per 15 minutes
  message: {
    success: false,
    message: 'Too many requests. Please slow down.',
  },
})

module.exports = {
  aiRateLimiter,
  strictRateLimiter,
  generalRateLimiter,
}

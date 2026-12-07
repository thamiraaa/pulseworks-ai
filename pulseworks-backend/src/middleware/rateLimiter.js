const rateLimit = require('express-rate-limit')
const { ipKeyGenerator } = require('express-rate-limit')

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
  // Use user ID as key if authenticated, otherwise use IP with proper IPv6 handling
  keyGenerator: (req) => {
    if (req.user) {
      return req.user._id.toString()
    }
    return ipKeyGenerator(req) // Use proper IPv6 handler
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
    return ipKeyGenerator(req) // Use proper IPv6 handler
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
  keyGenerator: ipKeyGenerator, // Use proper IPv6 handler
})

module.exports = {
  aiRateLimiter,
  strictRateLimiter,
  generalRateLimiter,
}

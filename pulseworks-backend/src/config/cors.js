function createOriginValidator() {
  const configuredOrigins = process.env.CLIENT_ORIGIN
  if (!configuredOrigins && process.env.NODE_ENV === 'production') {
    throw new Error('CLIENT_ORIGIN must be set in production')
  }

  const allowedOrigins = (configuredOrigins || 'http://localhost:5173')
    .split(',')
    .map((origin) => {
      const value = origin.trim()
      let parsed
      try {
        parsed = new URL(value)
      } catch {
        throw new Error(`Invalid CLIENT_ORIGIN: ${value}`)
      }

      if (
        !['http:', 'https:'].includes(parsed.protocol) ||
        parsed.pathname !== '/' ||
        parsed.search ||
        parsed.hash ||
        (process.env.NODE_ENV === 'production' && parsed.protocol !== 'https:')
      ) {
        throw new Error(`Invalid CLIENT_ORIGIN: ${value}`)
      }

      return parsed.origin
    })

  return (origin, callback) => {
    callback(null, !origin || allowedOrigins.includes(origin))
  }
}

module.exports = { createOriginValidator }

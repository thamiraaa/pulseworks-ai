// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || err.statusCode || 500
  let message = err.message || 'Internal Server Error'

  if (err.name === 'ValidationError' && err.errors) {
    status = 400
    message = Object.values(err.errors).map((e) => e.message).join(', ')
  } else if (err.name === 'CastError') {
    status = 400
    message = `Invalid ${err.path || 'resource'} ID`
  } else if (err.code === 11000) {
    status = 409
    const field = Object.keys(err.keyValue || {})[0] || 'field'
    message = `Duplicate value for ${field}`
  } else if (err.name === 'MulterError') {
    status = 400
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File size exceeds 5MB limit' : err.message
  }

  if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
    console.error(`[Error] ${status} - ${message}`)
  }

  res.status(status).json({ success: false, message })
}

module.exports = errorHandler

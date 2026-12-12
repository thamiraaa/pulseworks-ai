const express = require('express')
const helmet = require('helmet')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const { createOriginValidator } = require('./config/cors')

const authRoutes = require('./routes/auth')
const taskRoutes = require('./routes/tasks')
const userRoutes = require('./routes/users')
const uploadRoutes = require('./routes/upload')
const aiRoutes = require('./routes/ai')
const chatRoutes = require('./routes/chat')
const notificationRoutes = require('./routes/notifications')
const activityRoutes = require('./routes/activity')
const documentRoutes = require('./routes/documents')
const errorHandler = require('./middleware/errorHandler')

const app = express()

if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1)
}

// Security headers
app.use(
  helmet({
    strictTransportSecurity: {
      maxAge: 31536000,
      includeSubDomains: true,
    },
  })
)

// CORS — only allow configured client origin with credentials
app.use(
  cors({
    origin: createOriginValidator(),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
)

// Cookie parser - must be before routes
app.use(cookieParser())

// Body parsing
app.use(express.json({ limit: '10kb' }))

// Recursive NoSQL injection sanitizer — strips $ and . keys (Express 5 compatible)
function stripUnsafeKeys(obj) {
  if (!obj || typeof obj !== 'object') return
  if (Array.isArray(obj)) {
    obj.forEach(stripUnsafeKeys)
    return
  }
  Object.keys(obj).forEach((key) => {
    if (key.startsWith('$') || key.includes('.')) {
      delete obj[key]
    } else if (typeof obj[key] === 'object' && obj[key] !== null) {
      stripUnsafeKeys(obj[key])
    }
  })
}

app.use((req, res, next) => {
  stripUnsafeKeys(req.body)
  stripUnsafeKeys(req.query)
  next()
})

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/users', userRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/chat', chatRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/activity', activityRoutes)
app.use('/api/documents', documentRoutes)

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', env: process.env.NODE_ENV }))

// 404 handler
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }))

// Global error handler
app.use(errorHandler)

module.exports = app

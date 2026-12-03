const express = require('express')
const helmet = require('helmet')
const cors = require('cors')
const mongoose = require('mongoose')
const cookieParser = require('cookie-parser')
require('dotenv').config()

const authRoutes = require('./src/routes/auth')
const taskRoutes = require('./src/routes/tasks')
const userRoutes = require('./src/routes/users')
const uploadRoutes = require('./src/routes/upload')
const aiRoutes = require('./src/routes/ai')
const chatRoutes = require('./src/routes/chat')
const errorHandler = require('./src/middleware/errorHandler')

const app = express()

// Security headers
app.use(helmet())

// CORS — only allow configured client origin with credentials
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true, // Allow cookies to be sent
}))

// Cookie parser - must be before routes
app.use(cookieParser())

// Body parsing + NoSQL injection sanitization
app.use(express.json({ limit: '10kb' }))

// Manual sanitizer — strips $ and . keys from req.body (Express 5 compatible)
app.use((req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    const clean = (obj) => {
      Object.keys(obj).forEach((key) => {
        if (key.startsWith('$') || key.includes('.')) {
          delete obj[key]
        } else if (typeof obj[key] === 'object' && obj[key] !== null) {
          clean(obj[key])
        }
      })
    }
    clean(req.body)
  }
  next()
})

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/tasks', taskRoutes)
app.use('/api/users', userRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/chat', chatRoutes)

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', env: process.env.NODE_ENV }))

// 404 handler
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }))

// Global error handler
app.use(errorHandler)

// DB + Server
const PORT = process.env.PORT || 5000

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected')
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`))
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message)
    process.exit(1)
  })

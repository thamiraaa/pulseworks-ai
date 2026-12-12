const mongoose = require('mongoose')
const http = require('http')
require('dotenv').config()

const app = require('./src/app')
const { initializeSocket } = require('./src/services/socketService')

const server = http.createServer(app)
const PORT = process.env.PORT || 5000

function startServer() {
  return mongoose
    .connect(process.env.MONGODB_URI)
    .then(() => {
      console.log('MongoDB connected')
      initializeSocket(server)

      return server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`)
        console.log('Socket.io ready for real-time connections')
      })
    })
    .catch((err) => {
      console.error('MongoDB connection failed:', err.message)
      process.exit(1)
    })
}

if (require.main === module) {
  startServer()
}

module.exports = { app, server, startServer }

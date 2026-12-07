const crypto = require('crypto')
const { Server } = require('socket.io')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const Activity = require('../models/Activity')
const Notification = require('../models/Notification')

let io = null
const connectedUsers = new Map() // userId -> { userId, name, email, role, socketId }

function extractTokenFromCookie(cookieHeader) {
  if (!cookieHeader || typeof cookieHeader !== 'string') return null
  const match = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('auth_token='))
  return match ? decodeURIComponent(match.slice('auth_token='.length)) : null
}

/**
 * Initialize Socket.io server
 */
function initializeSocket(server) {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  })

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        extractTokenFromCookie(socket.handshake.headers?.cookie)

      if (!token) {
        return next(new Error('Authentication required'))
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'pulseworks-dev-fallback-secret-change-in-production'
      )
      const user = await User.findById(decoded.userId).select('-passwordHash')

      if (!user) {
        return next(new Error('User not found'))
      }

      socket.userId = user._id.toString()
      socket.user = user
      next()
    } catch {
      next(new Error('Invalid token'))
    }
  })

  // Connection handler
  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.name} (${socket.userId})`)

    connectedUsers.set(socket.userId, {
      userId: socket.userId,
      name: socket.user.name,
      email: socket.user.email,
      role: socket.user.role,
      socketId: socket.id,
    })

    // Join user's personal room for direct 1-to-1 messages and notifications
    socket.join(`user:${socket.userId}`)

    // Broadcast updated online users list to everyone
    const onlineUsers = Array.from(connectedUsers.values())
    io.emit('online_users_list', onlineUsers)
    socket.emit('user_online', {
      userId: socket.userId,
      onlineUsers: onlineUsers.map((u) => u.userId),
      users: onlineUsers,
    })

    // Notify others about user joining
    void broadcastActivity({
      type: 'user_login',
      user: socket.userId,
      userName: socket.user.name,
      userRole: socket.user.role,
      metadata: {
        message: `${socket.user.name} joined the workspace`,
      },
    })

    // Handle requesting online users
    socket.on('get_online_users', () => {
      socket.emit('online_users_list', Array.from(connectedUsers.values()))
    })

    // Handle One-to-One or Workspace Chat messages
    socket.on('chat_message', async (payload = {}) => {
      const text = typeof payload.text === 'string' ? payload.text.trim() : ''
      if (!text) return

      const recipientId = payload.recipientId ? String(payload.recipientId) : null
      const chatPayload = {
        id: crypto.randomUUID(),
        senderId: socket.userId,
        senderName: socket.user.name,
        senderRole: socket.user.role,
        recipientId,
        text,
        timestamp: new Date().toISOString(),
      }

      if (recipientId && recipientId !== 'all') {
        // Send to recipient and echo back to sender's room
        io.to(`user:${recipientId}`).emit('chat_message', chatPayload)
        if (recipientId !== socket.userId) {
          io.to(`user:${socket.userId}`).emit('chat_message', chatPayload)
          await sendNotification({
            recipient: recipientId,
            sender: socket.userId,
            type: 'chat_message',
            title: `New message from ${socket.user.name}`,
            message: text.slice(0, 100),
            link: '/chat',
          })
        }
      } else {
        // Workspace-wide live chat message
        io.emit('chat_message', chatPayload)
      }

      void broadcastActivity({
        type: 'chat_message',
        user: socket.userId,
        userName: socket.user.name,
        userRole: socket.user.role,
        metadata: {
          message: recipientId
            ? `${socket.user.name} sent a direct message`
            : `${socket.user.name} posted in workspace chat`,
        },
      })
    })

    // Handle typing indicator
    socket.on('typing', (data = {}) => {
      const typingPayload = {
        userId: socket.userId,
        userName: socket.user.name,
        recipientId: data.recipientId || null,
        location: data.location || 'chat',
      }
      if (data.recipientId && data.recipientId !== 'all') {
        io.to(`user:${data.recipientId}`).emit('user_typing', typingPayload)
      } else {
        socket.broadcast.emit('user_typing', typingPayload)
      }
    })

    // Handle stop typing
    socket.on('stop_typing', (data = {}) => {
      const stopPayload = { userId: socket.userId, recipientId: data.recipientId || null }
      if (data.recipientId && data.recipientId !== 'all') {
        io.to(`user:${data.recipientId}`).emit('user_stop_typing', stopPayload)
      } else {
        socket.broadcast.emit('user_stop_typing', stopPayload)
      }
    })

    // Handle mark notification as read
    socket.on('mark_notification_read', async (notificationId) => {
      try {
        await Notification.findOneAndUpdate(
          { _id: notificationId, recipient: socket.userId },
          {
            isRead: true,
            readAt: new Date(),
          }
        )
        socket.emit('notification_marked_read', { notificationId })
      } catch (error) {
        console.error('Error marking notification as read:', error)
      }
    })

    // Handle mark all notifications as read
    socket.on('mark_all_notifications_read', async () => {
      try {
        await Notification.updateMany(
          { recipient: socket.userId, isRead: false },
          { isRead: true, readAt: new Date() }
        )
        socket.emit('all_notifications_marked_read')
      } catch (error) {
        console.error('Error marking all notifications as read:', error)
      }
    })

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.name}`)
      connectedUsers.delete(socket.userId)
      io.emit('online_users_list', Array.from(connectedUsers.values()))

      void broadcastActivity({
        type: 'user_logout',
        user: socket.userId,
        userName: socket.user.name,
        userRole: socket.user.role,
        metadata: {
          message: `${socket.user.name} left the workspace`,
        },
      })
    })
  })

  console.log('Socket.io initialized')
  return io
}

/**
 * Broadcast activity to all connected clients
 */
async function broadcastActivity(activityData) {
  if (!io) return

  try {
    const activity = await Activity.create(activityData)

    io.emit('activity', {
      _id: activity._id,
      type: activity.type,
      user: activity.user,
      userName: activity.userName,
      userRole: activity.userRole,
      metadata: activity.metadata,
      createdAt: activity.createdAt,
    })

    return activity
  } catch (error) {
    console.error('Error broadcasting activity:', error)
  }
}

/**
 * Send notification to specific user
 */
async function sendNotification(notificationData) {
  if (!io) return

  try {
    const notification = await Notification.create(notificationData)

    io.to(`user:${notification.recipient}`).emit('notification', {
      _id: notification._id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      link: notification.link,
      metadata: notification.metadata,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
    })

    return notification
  } catch (error) {
    console.error('Error sending notification:', error)
  }
}

/**
 * Broadcast task update
 */
function broadcastTaskUpdate(action, task, user) {
  if (!io) return

  const activityType = {
    created: 'task_created',
    updated: 'task_updated',
    deleted: 'task_deleted',
    status_changed: 'task_status_changed',
  }[action]

  void broadcastActivity({
    type: activityType,
    user: user._id,
    userName: user.name,
    userRole: user.role,
    metadata: {
      taskId: task._id,
      taskTitle: task.title,
      message: `${user.name} ${action} task: ${task.title}`,
    },
  })

  io.emit('task_update', {
    action,
    task,
    user: {
      _id: user._id,
      name: user.name,
      role: user.role,
    },
  })
}

/**
 * Get online users
 */
function getOnlineUsers() {
  return Array.from(connectedUsers.keys())
}

/**
 * Check if user is online
 */
function isUserOnline(userId) {
  return connectedUsers.has(userId.toString())
}

module.exports = {
  initializeSocket,
  broadcastActivity,
  sendNotification,
  broadcastTaskUpdate,
  getOnlineUsers,
  isUserOnline,
}

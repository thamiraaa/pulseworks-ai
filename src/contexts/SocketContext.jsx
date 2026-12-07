import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext'

const SocketContext = createContext(null)

export function SocketProvider({ children }) {
  const socketRef = useRef(null)
  const [socket, setSocket] = useState(null)
  const [connected, setConnected] = useState(false)
  const [activities, setActivities] = useState([])
  const [notifications, setNotifications] = useState([])
  const [onlineUsers, setOnlineUsers] = useState([])
  const [chatMessages, setChatMessages] = useState([])
  const [typingUsers, setTypingUsers] = useState({})
  const { user, token, isAuthenticated } = useAuth()

  useEffect(() => {
    if (!isAuthenticated || !user) {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
      return
    }

    const newSocket = io(import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000', {
      auth: token ? { token } : undefined,
      withCredentials: true,
    })

    socketRef.current = newSocket

    newSocket.on('connect', () => {
      setSocket(newSocket)
      setConnected(true)
      newSocket.emit('get_online_users')
    })

    newSocket.on('disconnect', () => {
      setConnected(false)
    })

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message)
      setConnected(false)
    })

    newSocket.on('activity', (activity) => {
      setActivities((prev) => [activity, ...prev].slice(0, 50))
    })

    newSocket.on('notification', (notification) => {
      setNotifications((prev) => [notification, ...prev])

      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.message,
          icon: '/favicon.svg',
        })
      }
    })

    newSocket.on('online_users_list', (users) => {
      setOnlineUsers(Array.isArray(users) ? users : [])
    })

    newSocket.on('user_online', (data) => {
      if (Array.isArray(data?.users)) {
        setOnlineUsers(data.users)
      }
    })

    newSocket.on('chat_message', (msg) => {
      setChatMessages((prev) => [...prev, msg].slice(-100))
    })

    newSocket.on('user_typing', (data) => {
      if (!data?.userId) return
      setTypingUsers((prev) => ({ ...prev, [data.userId]: data.userName }))
    })

    newSocket.on('user_stop_typing', (data) => {
      if (!data?.userId) return
      setTypingUsers((prev) => {
        const next = { ...prev }
        delete next[data.userId]
        return next
      })
    })

    return () => {
      newSocket.disconnect()
      if (socketRef.current === newSocket) {
        socketRef.current = null
      }
      setSocket(null)
      setConnected(false)
      setOnlineUsers([])
    }
  }, [isAuthenticated, user, token])

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission()
    }
  }, [])

  function sendChatMessage(text, recipientId = 'all') {
    if (!socketRef.current || !text.trim()) return
    socketRef.current.emit('chat_message', { text: text.trim(), recipientId })
  }

  function emitTyping(recipientId = 'all') {
    socketRef.current?.emit('typing', { recipientId, location: 'chat' })
  }

  function emitStopTyping(recipientId = 'all') {
    socketRef.current?.emit('stop_typing', { recipientId })
  }

  const value = {
    socket,
    connected,
    activities,
    notifications,
    onlineUsers,
    chatMessages,
    typingUsers,
    sendChatMessage,
    emitTyping,
    emitStopTyping,
    setNotifications,
    setActivities,
  }

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
}

export function useSocket() {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider')
  }
  return context
}

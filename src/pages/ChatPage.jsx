import { useState, useEffect, useRef } from 'react'
import { chatApi } from '../api/chat'
import { useAuth } from '../contexts/AuthContext'
import { useSocket } from '../contexts/SocketContext'

export default function ChatPage() {
  const [activeTab, setActiveTab] = useState('live') // 'live' (Socket.io 1-to-1) | 'ai' (AI Assistant)

  // Live Socket.io One-to-One Chat state
  const { user } = useAuth()
  const {
    connected,
    onlineUsers,
    chatMessages,
    typingUsers,
    sendChatMessage,
    emitTyping,
    emitStopTyping,
  } = useSocket()
  const [selectedRecipient, setSelectedRecipient] = useState('all')
  const [unreadByPeer, setUnreadByPeer] = useState({})
  const [liveInput, setLiveInput] = useState('')
  const liveEndRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  const hasLoadedAiRef = useRef(false)

  // AI Assistant state
  const [sessions, setSessions] = useState([])
  const [currentSession, setCurrentSession] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [aiError, setAiError] = useState(null)
  const messagesEndRef = useRef(null)

  const peers = onlineUsers.filter((u) => u.userId !== user?._id)

  useEffect(() => {
    liveEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, selectedRecipient])

  useEffect(() => {
    const latest = chatMessages[chatMessages.length - 1]
    if (!latest || !user?._id) return
    if (latest.recipientId === user._id && latest.senderId !== user._id) {
      if (selectedRecipient === 'all') {
        setSelectedRecipient(latest.senderId)
      } else if (selectedRecipient !== latest.senderId) {
        setUnreadByPeer((prev) => ({
          ...prev,
          [latest.senderId]: (prev[latest.senderId] || 0) + 1,
        }))
      }
    }
  }, [chatMessages, user?._id, selectedRecipient])

  useEffect(() => {
    if (activeTab === 'ai' && !hasLoadedAiRef.current) {
      hasLoadedAiRef.current = true
      void loadSessions()
    }
  }, [activeTab])

  useEffect(() => {
    if (currentSession) {
      void loadMessages(currentSession._id)
    }
  }, [currentSession])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function handleLiveSend(e) {
    e?.preventDefault()
    if (!liveInput.trim() || !connected) return
    sendChatMessage(liveInput, selectedRecipient)
    emitStopTyping(selectedRecipient)
    setLiveInput('')
  }

  function handleLiveInputChange(e) {
    setLiveInput(e.target.value)
    emitTyping(selectedRecipient)
    clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(() => {
      emitStopTyping(selectedRecipient)
    }, 1200)
  }

  const visibleLiveMessages = chatMessages.filter((msg) => {
    if (selectedRecipient === 'all') {
      return !msg.recipientId || msg.recipientId === 'all'
    }
    return (
      (msg.senderId === user?._id && msg.recipientId === selectedRecipient) ||
      (msg.senderId === selectedRecipient && msg.recipientId === user?._id)
    )
  })

  async function loadSessions() {
    try {
      setLoading(true)
      setAiError(null)
      const response = await chatApi.getSessions()
      setSessions(response.data)

      if (response.data.length > 0) {
        setCurrentSession(response.data[0])
      } else {
        await createNewChat()
      }
    } catch (error) {
      setAiError(error.message || 'Failed to load chat sessions')
    } finally {
      setLoading(false)
    }
  }

  async function loadMessages(sessionId) {
    try {
      const response = await chatApi.getSession(sessionId)
      setMessages(response.data.messages || [])
    } catch (error) {
      setAiError(error.message || 'Failed to load messages')
    }
  }

  async function createNewChat() {
    try {
      setLoading(true)
      setAiError(null)
      const response = await chatApi.createSession()
      const newSession = response.data
      setSessions((prev) => [newSession, ...prev])
      setCurrentSession(newSession)
      setMessages(newSession.messages || [])
    } catch (error) {
      setAiError(error.message || 'Failed to create chat session')
    } finally {
      setLoading(false)
    }
  }

  async function sendAiMessage() {
    if (!input.trim() || sending || !currentSession) return

    const userMessage = input.trim()
    setInput('')
    setSending(true)
    setAiError(null)

    const tempUserMsg = {
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    }
    const previousMessages = messages
    setMessages((prev) => [...prev, tempUserMsg])

    try {
      const response = await chatApi.sendMessage(currentSession._id, userMessage)
      setMessages([...previousMessages, response.data.userMessage, response.data.aiMessage])

      if (response.data.session.title !== currentSession.title) {
        setCurrentSession({ ...currentSession, title: response.data.session.title })
        setSessions((prev) =>
          prev.map((s) =>
            s._id === currentSession._id ? { ...s, title: response.data.session.title } : s
          )
        )
      }
    } catch (error) {
      setAiError(error.message || 'Failed to send message')
      setMessages(previousMessages)
    } finally {
      setSending(false)
    }
  }

  const activeTypingNames = Object.entries(typingUsers)
    .filter(([uid]) => uid !== user?._id)
    .map(([, name]) => name)

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
      {/* Mode Switcher */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-200">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('live')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'live'
                ? 'bg-indigo-600 text-white'
                : 'text-gray-600 hover:bg-gray-200'
            }`}
          >
            One-to-One Chat (Socket.io)
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'ai'
                ? 'bg-indigo-600 text-white'
                : 'text-gray-600 hover:bg-gray-200'
            }`}
          >
            PulseWorks AI Chat
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'
            }`}
          />
          <span className={connected ? 'text-emerald-700' : 'text-red-600'}>
            Status: {connected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </div>

      {activeTab === 'live' ? (
        <div className="flex flex-1 overflow-hidden">
          {/* Online Users Sidebar */}
          <div className="w-72 border-r border-gray-200 bg-gray-50 flex flex-col">
            <div className="p-4 border-b border-gray-200 bg-white">
              <h2 className="text-base font-bold text-gray-800">One-to-One Chat</h2>
              <p className="text-xs text-gray-600 mt-1">
                Status:{' '}
                <span className={connected ? 'text-emerald-600 font-semibold' : 'text-red-600 font-semibold'}>
                  {connected ? 'Connected' : 'Disconnected'}
                </span>
              </p>
              <p className="text-xs font-mono text-gray-500 mt-1 break-all">
                {user?._id || 'Not signed in'}
              </p>
            </div>

            <div className="p-3 flex-1 overflow-y-auto space-y-1">
              <p className="text-xs font-semibold uppercase text-gray-400 px-2 pb-1">
                Channels &amp; Online Users ({onlineUsers.length})
              </p>
              <button
                onClick={() => setSelectedRecipient('all')}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  selectedRecipient === 'all'
                    ? 'bg-indigo-100 text-indigo-800 font-medium'
                    : 'hover:bg-gray-200 text-gray-700'
                }`}
              >
                <div>Workspace Room (All Online)</div>
                <div className="text-xs text-gray-500">Broadcast to connected users</div>
              </button>

              {peers.length === 0 ? (
                <p className="text-xs text-gray-500 px-3 py-3">
                  Open another browser window logged in as a second user for direct 1-to-1 chat, or send in Workspace Room.
                </p>
              ) : (
                peers.map((peer) => (
                  <button
                    key={peer.userId}
                    onClick={() => {
                      setSelectedRecipient(peer.userId)
                      setUnreadByPeer((prev) => ({ ...prev, [peer.userId]: 0 }))
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                      selectedRecipient === peer.userId
                        ? 'bg-indigo-100 text-indigo-800 font-medium'
                        : 'hover:bg-gray-200 text-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate">{peer.name}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {unreadByPeer[peer.userId] > 0 && (
                          <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-indigo-600 text-white font-semibold">
                            {unreadByPeer[peer.userId]}
                          </span>
                        )}
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      </div>
                    </div>
                    <div className="text-[11px] font-mono text-gray-500 truncate">{peer.userId}</div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Live Chat Panel */}
          <div className="flex-1 flex flex-col bg-gray-50">
            <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-800">
                  {selectedRecipient === 'all'
                    ? 'Workspace Live Room'
                    : `Direct Chat with ${
                        peers.find((p) => p.userId === selectedRecipient)?.name || selectedRecipient
                      }`}
                </h3>
                <p className="text-xs text-gray-500">Real-time Socket.io messaging</p>
              </div>
              {activeTypingNames.length > 0 && (
                <span className="text-xs text-indigo-600 italic">
                  {activeTypingNames.join(', ')} typing...
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {visibleLiveMessages.length === 0 ? (
                <div className="text-center text-gray-400 text-sm mt-12">
                  No messages yet. Type a message below to test real-time Socket.io chat.
                </div>
              ) : (
                visibleLiveMessages.map((msg) => {
                  const isMine = msg.senderId === user?._id
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-md rounded-xl px-4 py-2.5 shadow-sm text-sm ${
                          isMine
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white border border-gray-200 text-gray-800'
                        }`}
                      >
                        <div
                          className={`text-[11px] font-semibold mb-0.5 ${
                            isMine ? 'text-indigo-100' : 'text-indigo-600'
                          }`}
                        >
                          {isMine ? 'You' : msg.senderName}
                        </div>
                        <div className="whitespace-pre-wrap">{msg.text}</div>
                        <div
                          className={`text-[10px] mt-1 ${
                            isMine ? 'text-indigo-200' : 'text-gray-400'
                          }`}
                        >
                          {new Date(msg.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
              <div ref={liveEndRef} />
            </div>

            <form
              onSubmit={handleLiveSend}
              className="bg-white border-t border-gray-200 p-4 flex gap-2"
            >
              <input
                type="text"
                value={liveInput}
                onChange={handleLiveInputChange}
                placeholder="Type your message..."
                disabled={!connected}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-100"
              />
              <button
                type="submit"
                disabled={!connected || !liveInput.trim()}
                className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 overflow-hidden bg-gray-50">
          {/* Sidebar - AI Chat Sessions */}
          <div className="w-72 bg-white border-r border-gray-200 flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <button
                onClick={createNewChat}
                className="w-full bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                + New Chat
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              <h3 className="text-xs font-semibold text-gray-500 uppercase px-3 py-2">
                Previous Chats
              </h3>
              {loading ? (
                <div className="p-4 text-center text-gray-500 text-sm">Loading...</div>
              ) : sessions.length === 0 ? (
                <div className="p-4 text-center text-gray-500 text-sm">No chats yet</div>
              ) : (
                sessions.map((session) => (
                  <button
                    key={session._id}
                    onClick={() => setCurrentSession(session)}
                    className={`w-full text-left px-3 py-2 rounded-lg mb-1 transition-colors ${
                      currentSession?._id === session._id
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'hover:bg-gray-100 text-gray-700'
                    }`}
                  >
                    <div className="font-medium text-sm truncate">{session.title}</div>
                    <div className="text-xs text-gray-500 truncate">{session.preview}</div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Main AI Chat Area */}
          <div className="flex-1 flex flex-col">
            <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-gray-800">PulseWorks AI Chat</h2>
                <p className="text-xs text-gray-500">Your intelligent workspace assistant</p>
              </div>
              <span className="text-xs font-medium text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full">
                AI Assistant
              </span>
            </div>

            {aiError && (
              <div className="mx-6 mt-3 rounded-lg bg-red-50 border border-red-200 px-4 py-2 text-sm text-red-700">
                {aiError}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((message, index) => (
                <div
                  key={message._id || index}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-2xl ${
                      message.role === 'user'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-gray-200 text-gray-800'
                    } rounded-2xl px-4 py-3 shadow-sm`}
                  >
                    <div className="text-sm whitespace-pre-wrap">{message.content}</div>
                    <div
                      className={`text-xs mt-1 ${
                        message.role === 'user' ? 'text-indigo-200' : 'text-gray-400'
                      }`}
                    >
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <div className="bg-white border-t border-gray-200 p-4 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    void sendAiMessage()
                  }
                }}
                placeholder="Ask PulseWorks AI anything..."
                disabled={sending || !currentSession}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-100"
              />
              <button
                onClick={sendAiMessage}
                disabled={!input.trim() || sending || !currentSession}
                className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? 'Sending...' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

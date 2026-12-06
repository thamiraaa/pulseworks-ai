import { useState, useEffect, useRef } from 'react'
import { chatApi } from '../api/chat'
import { useAuth } from '../contexts/AuthContext'

export default function ChatPage() {
  const [sessions, setSessions] = useState([])
  const [currentSession, setCurrentSession] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef(null)
  const { user } = useAuth()

  useEffect(() => {
    loadSessions()
  }, [])

  useEffect(() => {
    if (currentSession) {
      loadMessages(currentSession._id)
    }
  }, [currentSession])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  function scrollToBottom() {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  async function loadSessions() {
    try {
      setLoading(true)
      const response = await chatApi.getSessions()
      console.log('Loaded sessions:', response.data)
      setSessions(response.data)

      // Auto-select first session or create new one
      if (response.data.length > 0) {
        setCurrentSession(response.data[0])
        console.log('Selected existing session:', response.data[0])
      } else {
        console.log('No sessions found, creating new chat...')
        await createNewChat()
      }
    } catch (error) {
      console.error('Failed to load sessions:', error)
      alert('Failed to load chat sessions. Error: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadMessages(sessionId) {
    try {
      const response = await chatApi.getSession(sessionId)
      setMessages(response.data.messages || [])
    } catch (error) {
      console.error('Failed to load messages:', error)
    }
  }

  async function createNewChat() {
    try {
      setLoading(true)
      console.log('Creating new chat session...')
      const response = await chatApi.createSession()
      console.log('New session created:', response)
      const newSession = response.data
      setSessions([newSession, ...sessions])
      setCurrentSession(newSession)
      setMessages(newSession.messages || [])
      console.log('Current session set:', newSession)
      setLoading(false)
    } catch (error) {
      console.error('Failed to create session:', error)
      alert('Failed to create chat session. Error: ' + error.message + '\n\nPlease check if you are logged in.')
      setLoading(false)
    }
  }

  async function sendMessage() {
    console.log('Send message clicked. Input:', input, 'Current session:', currentSession)
    
    if (!input.trim() || sending) {
      console.log('Message empty or already sending')
      return
    }

    // If no session exists, create one first
    if (!currentSession) {
      console.log('No session, creating new one...')
      await createNewChat()
      // Wait a bit for session to be created
      setTimeout(() => sendMessage(), 500)
      return
    }

    const userMessage = input.trim()
    setInput('')
    setSending(true)

    // Optimistically add user message
    const tempUserMsg = {
      role: 'user',
      content: userMessage,
      timestamp: new Date(),
    }
    setMessages([...messages, tempUserMsg])

    try {
      const response = await chatApi.sendMessage(currentSession._id, userMessage)

      // Replace optimistic message with real ones
      setMessages([...messages, response.data.userMessage, response.data.aiMessage])

      // Update session title if changed
      if (response.data.session.title !== currentSession.title) {
        setCurrentSession({ ...currentSession, title: response.data.session.title })
        setSessions(
          sessions.map((s) =>
            s._id === currentSession._id ? { ...s, title: response.data.session.title } : s
          )
        )
      }
    } catch (error) {
      console.error('Failed to send message:', error)
      // Remove optimistic message on error
      setMessages(messages)
    } finally {
      setSending(false)
    }
  }

  function handleKeyPress(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="flex h-[calc(100vh-7rem)] bg-gray-50">
      {/* Sidebar - Chat Sessions */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <button
            onClick={createNewChat}
            className="w-full bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-2">
            <h3 className="text-xs font-semibold text-gray-500 uppercase px-3 py-2">Previous Chats</h3>
            {loading ? (
              <div className="p-4 text-center text-gray-500">Loading...</div>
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
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-800">PulseWorks AI Chat</h2>
              <p className="text-sm text-gray-500">Your intelligent workspace assistant</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 rounded-full">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs font-medium text-indigo-700">AI Assistant</span>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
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
                  className={`text-xs mt-1 ${message.role === 'user' ? 'text-indigo-200' : 'text-gray-400'}`}
                >
                  {new Date(message.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-200 rounded-2xl px-4 py-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                  <span className="text-sm text-gray-500">Thinking...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="bg-white border-t border-gray-200 p-4">
          <div className="max-w-4xl mx-auto">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask PulseWorks AI anything..."
                disabled={sending}
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || sending}
                className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-400 flex items-center gap-2"
                title={!currentSession ? 'Click "New Chat" to start' : sending ? 'Sending...' : 'Send message'}
              >
                {sending ? (
                  <>
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  </>
                ) : (
                  <>
                    Send
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

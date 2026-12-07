const express = require('express')
const ChatSession = require('../models/ChatSession')
const { authenticate } = require('../middleware/auth')
const { aiRateLimiter } = require('../middleware/rateLimiter')
const OpenAI = require('openai')

const router = express.Router()

// All chat routes require authentication
router.use(authenticate)

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null

/**
 * GET /api/chat/sessions
 * Get all chat sessions for current user
 */
router.get('/sessions', async (req, res, next) => {
  try {
    const sessions = await ChatSession.find({ userId: req.user._id, isActive: true })
      .sort({ lastMessageAt: -1 })
      .select('title lastMessageAt createdAt messages')
      .limit(50)

    res.json({
      success: true,
      data: sessions.map((session) => ({
        _id: session._id,
        title: session.title,
        lastMessageAt: session.lastMessageAt,
        createdAt: session.createdAt,
        messageCount: session.messages.length,
        preview: session.messages.length > 0 ? session.messages[session.messages.length - 1].content.substring(0, 50) : '',
      })),
    })
  } catch (err) {
    next(err)
  }
})

/**
 * GET /api/chat/sessions/:id
 * Get specific chat session with all messages
 */
router.get('/sessions/:id', async (req, res, next) => {
  try {
    const session = await ChatSession.findOne({
      _id: req.params.id,
      userId: req.user._id,
    })

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Chat session not found',
      })
    }

    res.json({
      success: true,
      data: session,
    })
  } catch (err) {
    next(err)
  }
})

/**
 * POST /api/chat/sessions
 * Create new chat session
 */
router.post('/sessions', async (req, res, next) => {
  try {
    const { title } = req.body

    const session = await ChatSession.create({
      title: title || 'New Chat',
      userId: req.user._id,
      messages: [
        {
          role: 'assistant',
          content: "Hello! I'm PulseWorks AI 👋\n\nHow can I help you today?",
          timestamp: new Date(),
        },
      ],
    })

    res.status(201).json({
      success: true,
      data: session,
    })
  } catch (err) {
    next(err)
  }
})

/**
 * POST /api/chat/sessions/:id/messages
 * Send message to AI and get response
 */
router.post('/sessions/:id/messages', aiRateLimiter, async (req, res, next) => {
  try {
    const { message } = req.body

    if (!message || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Message cannot be empty',
      })
    }

    const session = await ChatSession.findOne({
      _id: req.params.id,
      userId: req.user._id,
    })

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Chat session not found',
      })
    }

    // Add user message
    session.messages.push({
      role: 'user',
      content: message,
      timestamp: new Date(),
    })

    // Generate AI response
    let aiResponse

    if (openai) {
      try {
        // Prepare conversation history (last 10 messages for context)
        const recentMessages = session.messages.slice(-10).map((msg) => ({
          role: msg.role,
          content: msg.content,
        }))

        const completion = await openai.chat.completions.create({
          model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: `You are PulseWorks AI, a helpful workspace assistant. You help users with:
- Task management and organization
- Project planning and prioritization
- Productivity tips and workflow optimization
- General workspace questions

Be friendly, concise, and actionable. Use emojis when appropriate.`,
            },
            ...recentMessages,
          ],
          max_tokens: 500,
          temperature: 0.7,
        })

        aiResponse = completion.choices[0]?.message?.content
      } catch (aiError) {
        console.error('OpenAI error:', aiError.message)
        aiResponse = "I'm having trouble connecting right now. Please try again in a moment! 🔄"
      }
    } else {
      // Fallback responses
      const fallbackResponses = [
        "I'm here to help! However, the AI service is not configured. The admin needs to add an OpenAI API key.",
        'That\'s a great question! To give you the best answer, please ask the admin to configure the AI service.',
        "I'd love to assist, but I need the OpenAI API to be configured first. Please contact your admin!",
      ]
      aiResponse = fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)]
    }

    // Add AI response
    session.messages.push({
      role: 'assistant',
      content: aiResponse,
      timestamp: new Date(),
    })

    // Auto-generate title from first user message if still "New Chat"
    if (session.title === 'New Chat' && session.messages.length <= 3) {
      session.title = message.substring(0, 50) + (message.length > 50 ? '...' : '')
    }

    await session.save()

    res.json({
      success: true,
      data: {
        userMessage: session.messages[session.messages.length - 2],
        aiMessage: session.messages[session.messages.length - 1],
        session: {
          _id: session._id,
          title: session.title,
          messageCount: session.messages.length,
        },
      },
    })
  } catch (err) {
    next(err)
  }
})

/**
 * PUT /api/chat/sessions/:id
 * Update chat session (e.g., rename)
 */
router.put('/sessions/:id', async (req, res, next) => {
  try {
    const { title } = req.body

    const session = await ChatSession.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { title },
      { new: true, runValidators: true }
    )

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Chat session not found',
      })
    }

    res.json({
      success: true,
      data: session,
    })
  } catch (err) {
    next(err)
  }
})

/**
 * DELETE /api/chat/sessions/:id
 * Delete (archive) chat session
 */
router.delete('/sessions/:id', async (req, res, next) => {
  try {
    const session = await ChatSession.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isActive: false },
      { new: true }
    )

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Chat session not found',
      })
    }

    res.json({
      success: true,
      message: 'Chat session deleted',
    })
  } catch (err) {
    next(err)
  }
})

module.exports = router

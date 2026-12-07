const mongoose = require('mongoose')

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: true }
)

const chatSessionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, default: 'New Chat' },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    messages: [messageSchema],
    isActive: { type: Boolean, default: true },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
)

// Update lastMessageAt when new message is added (Mongoose 9 synchronous pre-hook)
chatSessionSchema.pre('save', function () {
  if (this.messages && this.messages.length > 0) {
    this.lastMessageAt = this.messages[this.messages.length - 1].timestamp
  }
})

module.exports = mongoose.model('ChatSession', chatSessionSchema)

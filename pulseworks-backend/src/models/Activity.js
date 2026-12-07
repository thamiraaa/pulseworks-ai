const mongoose = require('mongoose')

const activitySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        'task_created',
        'task_updated',
        'task_deleted',
        'task_status_changed',
        'user_joined',
        'user_login',
        'user_logout',
        'chat_message',
        'ai_summary_generated',
      ],
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userName: { type: String, required: true }, // Denormalized for performance
    userRole: { type: String, required: true },
    metadata: {
      taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
      taskTitle: String,
      oldValue: String,
      newValue: String,
      message: String,
    },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
)

// Index for efficient queries
activitySchema.index({ createdAt: -1 })
activitySchema.index({ user: 1, createdAt: -1 })
activitySchema.index({ type: 1, createdAt: -1 })

module.exports = mongoose.model('Activity', activitySchema)

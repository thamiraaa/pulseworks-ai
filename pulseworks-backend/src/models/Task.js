const mongoose = require('mongoose')

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 500 },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    status: { type: String, enum: ['todo', 'in-progress', 'done'], default: 'todo' },
    assignee: { type: String, required: true, trim: true },
    dueDate: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    attachments: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
        originalName: { type: String },
      },
    ],
    // AI-generated summary fields
    aiSummary: {
      text: { type: String },
      generatedAt: { type: Date },
      generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      model: { type: String },
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Task', taskSchema)

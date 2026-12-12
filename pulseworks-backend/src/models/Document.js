const mongoose = require('mongoose');

const DocumentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    filename: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      enum: ['pdf', 'docx', 'txt'],
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    uploadPath: {
      type: String,
      required: true,
    },
    textContent: {
      type: String,
      required: true,
    },
    summary: {
      type: String,
    },
    suggestedQuestions: [
      {
        type: String,
      },
    ],
    vectorIds: [
      {
        type: String,
      },
    ],
    qaHistory: [
      {
        question: String,
        answer: String,
        feedback: {
          type: String,
          enum: ['helpful', 'not-helpful', null],
          default: null,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    metadata: {
      wordCount: Number,
      pageCount: Number,
      uploadedAt: {
        type: Date,
        default: Date.now,
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Document', DocumentSchema);

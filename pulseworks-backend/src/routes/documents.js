const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const Document = require('../models/Document');
const { authenticate } = require('../middleware/auth');
const documentProcessingService = require('../services/documentProcessingService');
const documentQAService = require('../services/documentQAService');
const vectorService = require('../services/vectorService');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  },
});

const uploadMiddleware = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

// POST: Upload a document
router.post('/upload', authenticate, uploadMiddleware.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Validate file
    const fileType = documentProcessingService.validateFile(req.file);

    // Extract text from document
    const textContent = await documentProcessingService.extractText(req.file.path, fileType);

    if (!textContent || textContent.trim().length === 0) {
      await documentProcessingService.cleanupFile(req.file.path);
      return res.status(400).json({ error: 'Could not extract text from document' });
    }

    // Create document record
    const document = new Document({
      userId: req.user.id,
      filename: req.file.filename,
      originalName: req.file.originalname,
      fileType,
      fileSize: req.file.size,
      uploadPath: req.file.path,
      textContent,
    });

    // Process document for Q&A
    const qaData = await documentQAService.processDocumentForQA(textContent, document._id.toString());
    document.vectorIds = qaData.vectorIds;
    document.metadata = qaData.metadata;

    // Generate summary
    document.summary = await documentQAService.generateSummary(textContent);

    // Generate suggested questions
    document.suggestedQuestions = await documentQAService.generateSuggestedQuestions(textContent);

    // Save document
    await document.save();

    res.status(201).json({
      message: 'Document uploaded successfully',
      document: {
        id: document._id,
        filename: document.originalName,
        fileType: document.fileType,
        fileSize: document.fileSize,
        summary: document.summary,
        suggestedQuestions: document.suggestedQuestions,
        metadata: document.metadata,
      },
    });
  } catch (error) {
    console.error('Error uploading document:', error);
    if (req.file) {
      await documentProcessingService.cleanupFile(req.file.path);
    }
    res.status(500).json({ error: error.message || 'Error uploading document' });
  }
});

// GET: List all documents for user
router.get('/', authenticate, async (req, res) => {
  try {
    const documents = await Document.find({ userId: req.user.id }).select(
      'originalName fileType fileSize summary metadata createdAt'
    );

    res.json({
      documents,
      count: documents.length,
    });
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({ error: 'Error fetching documents' });
  }
});

// GET: Get specific document
router.get('/:id', authenticate, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json({
      id: document._id,
      originalName: document.originalName,
      fileType: document.fileType,
      fileSize: document.fileSize,
      summary: document.summary,
      suggestedQuestions: document.suggestedQuestions,
      metadata: document.metadata,
      createdAt: document.createdAt,
    });
  } catch (error) {
    console.error('Error fetching document:', error);
    res.status(500).json({ error: 'Error fetching document' });
  }
});

// POST: Ask question about document
router.post('/:id/ask', authenticate, async (req, res) => {
  try {
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Generate answer
    const answer = await documentQAService.answerQuestion(question, document._id.toString());

    // Save Q&A to history
    document.qaHistory.push({
      question,
      answer,
      createdAt: new Date(),
    });

    await document.save();

    res.json({
      question,
      answer,
      documentId: document._id,
    });
  } catch (error) {
    console.error('Error answering question:', error);
    res.status(500).json({ error: error.message || 'Error processing question' });
  }
});

// GET: Get document summary
router.get('/:id/summary', authenticate, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json({
      documentId: document._id,
      summary: document.summary,
    });
  } catch (error) {
    console.error('Error fetching summary:', error);
    res.status(500).json({ error: 'Error fetching summary' });
  }
});

// GET: Get suggested questions
router.get('/:id/suggested-questions', authenticate, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json({
      documentId: document._id,
      suggestedQuestions: document.suggestedQuestions,
    });
  } catch (error) {
    console.error('Error fetching suggested questions:', error);
    res.status(500).json({ error: 'Error fetching suggested questions' });
  }
});

// GET: Get Q&A history
router.get('/:id/qa-history', authenticate, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json({
      documentId: document._id,
      qaHistory: document.qaHistory,
    });
  } catch (error) {
    console.error('Error fetching Q&A history:', error);
    res.status(500).json({ error: 'Error fetching Q&A history' });
  }
});

// POST: Add Q&A feedback
router.post('/:id/qa-feedback', authenticate, async (req, res) => {
  try {
    const { qaIndex, feedback } = req.body;

    if (qaIndex === undefined || !['helpful', 'not-helpful'].includes(feedback)) {
      return res.status(400).json({ error: 'Invalid feedback data' });
    }

    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (qaIndex < 0 || qaIndex >= document.qaHistory.length) {
      return res.status(400).json({ error: 'Invalid Q&A index' });
    }

    document.qaHistory[qaIndex].feedback = feedback;
    await document.save();

    res.json({
      message: 'Feedback recorded',
      documentId: document._id,
    });
  } catch (error) {
    console.error('Error saving feedback:', error);
    res.status(500).json({ error: 'Error saving feedback' });
  }
});

// DELETE: Delete document
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Delete vectors from Pinecone
    if (document.vectorIds && document.vectorIds.length > 0) {
      await vectorService.deleteVectors(document.vectorIds);
    }

    // Delete file
    if (document.uploadPath) {
      await documentProcessingService.cleanupFile(document.uploadPath);
    }

    // Delete document from database
    await Document.findByIdAndDelete(req.params.id);

    res.json({
      message: 'Document deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({ error: 'Error deleting document' });
  }
});

module.exports = router;

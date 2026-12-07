const express = require('express')
const Task = require('../models/Task')
const { authenticate, authorize } = require('../middleware/auth')
const { broadcastTaskUpdate } = require('../services/socketService')

const router = express.Router()

// All task routes require authentication
router.use(authenticate)

const ALLOWED_FIELDS = ['title', 'description', 'priority', 'status', 'assignee', 'dueDate']

function sanitize(body) {
  return ALLOWED_FIELDS.reduce((acc, key) => {
    if (body[key] !== undefined) acc[key] = body[key]
    return acc
  }, {})
}

/**
 * GET /api/tasks
 * Get all tasks (all authenticated users)
 */
router.get('/', async (req, res, next) => {
  try {
    const { status, priority } = req.query
    const filter = {}
    if (typeof status === 'string' && status) filter.status = status
    if (typeof priority === 'string' && priority) filter.priority = priority
    const tasks = await Task.find(filter).sort({ createdAt: -1 })
    res.json({ success: true, data: tasks })
  } catch (err) {
    next(err)
  }
})

/**
 * GET /api/tasks/:id
 * Get task by ID (all authenticated users)
 */
router.get('/:id', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' })
    res.json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
})

/**
 * POST /api/tasks
 * Create new task (admin and member roles)
 */
router.post('/', authorize('admin', 'member'), async (req, res, next) => {
  try {
    const task = await Task.create({
      ...sanitize(req.body),
      createdBy: req.user._id,
    })

    // Broadcast real-time update
    broadcastTaskUpdate('created', task, req.user)

    res.status(201).json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
})

/**
 * PUT /api/tasks/:id
 * Update task (admin and member roles)
 */
router.put('/:id', authorize('admin', 'member'), async (req, res, next) => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, sanitize(req.body), { new: true, runValidators: true })
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' })
    
    // Broadcast real-time update
    broadcastTaskUpdate('updated', task, req.user)
    
    res.json({ success: true, data: task })
  } catch (err) {
    if (err.name === 'ValidationError') {
      err.status = 400
      err.message = Object.values(err.errors).map((e) => e.message).join(', ')
    }
    next(err)
  }
})

/**
 * DELETE /api/tasks/:id
 * Delete task (admin only)
 */
router.delete('/:id', authorize('admin'), async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id)
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' })
    
    // Broadcast real-time update
    broadcastTaskUpdate('deleted', task, req.user)
    
    res.json({ success: true, message: 'Task deleted' })
  } catch (err) {
    next(err)
  }
})

module.exports = router

const express = require('express')
const Task = require('../models/Task')

const router = express.Router()

const ALLOWED_FIELDS = ['title', 'description', 'priority', 'status', 'assignee', 'dueDate']

function sanitize(body) {
  return ALLOWED_FIELDS.reduce((acc, key) => {
    if (body[key] !== undefined) acc[key] = body[key]
    return acc
  }, {})
}

// GET /api/tasks
router.get('/', async (req, res, next) => {
  try {
    const { status, priority } = req.query
    const filter = {}
    if (status) filter.status = status
    if (priority) filter.priority = priority
    const tasks = await Task.find(filter).sort({ createdAt: -1 })
    res.json({ success: true, data: tasks })
  } catch (err) {
    next(err)
  }
})

// GET /api/tasks/:id
router.get('/:id', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' })
    res.json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
})

// POST /api/tasks
router.post('/', async (req, res, next) => {
  try {
    const task = await Task.create(sanitize(req.body))
    res.status(201).json({ success: true, data: task })
  } catch (err) {
    if (err.name === 'ValidationError') {
      err.status = 400
      err.message = Object.values(err.errors).map((e) => e.message).join(', ')
    }
    next(err)
  }
})

// PUT /api/tasks/:id
router.put('/:id', async (req, res, next) => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, sanitize(req.body), { new: true, runValidators: true })
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' })
    res.json({ success: true, data: task })
  } catch (err) {
    if (err.name === 'ValidationError') {
      err.status = 400
      err.message = Object.values(err.errors).map((e) => e.message).join(', ')
    }
    next(err)
  }
})

// DELETE /api/tasks/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id)
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' })
    res.json({ success: true, message: 'Task deleted' })
  } catch (err) {
    next(err)
  }
})

module.exports = router

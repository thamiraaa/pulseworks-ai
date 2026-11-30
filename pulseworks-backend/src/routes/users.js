const express = require('express')
const User = require('../models/User')

const router = express.Router()

// GET /api/users
router.get('/', async (req, res, next) => {
  try {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 })
    res.json({ success: true, data: users })
  } catch (err) {
    next(err)
  }
})

// GET /api/users/:id
router.get('/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-passwordHash')
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })
    res.json({ success: true, data: user })
  } catch (err) {
    next(err)
  }
})

// POST /api/users
router.post('/', async (req, res, next) => {
  try {
    const { name, email, role, password } = req.body
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'name, email and password are required' })
    }
    const user = await User.create({ name, email, role, passwordHash: password })
    res.status(201).json({ success: true, data: user })
  } catch (err) {
    if (err.code === 11000) { err.status = 409; err.message = 'Email already exists' }
    next(err)
  }
})

// PUT /api/users/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { name, role } = req.body
    const user = await User.findByIdAndUpdate(req.params.id, { name, role }, { new: true, runValidators: true }).select('-passwordHash')
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })
    res.json({ success: true, data: user })
  } catch (err) {
    next(err)
  }
})

// DELETE /api/users/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id)
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })
    res.json({ success: true, message: 'User deleted' })
  } catch (err) {
    next(err)
  }
})

module.exports = router

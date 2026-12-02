const express = require('express')
const bcrypt = require('bcryptjs')
const User = require('../models/User')
const { authenticate, authorize } = require('../middleware/auth')

const router = express.Router()

// All user management routes require authentication
router.use(authenticate)

/**
 * GET /api/users
 * List all users (admin only)
 */
router.get('/', authorize('admin'), async (req, res, next) => {
  try {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 })
    res.json({ success: true, data: users })
  } catch (err) {
    next(err)
  }
})

/**
 * GET /api/users/:id
 * Get user by ID (admin only, or user themselves)
 */
router.get('/:id', async (req, res, next) => {
  try {
    // Allow users to view their own profile, admins can view anyone
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own profile.',
      })
    }

    const user = await User.findById(req.params.id).select('-passwordHash')
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }
    res.json({ success: true, data: user })
  } catch (err) {
    next(err)
  }
})

/**
 * POST /api/users
 * Create new user (admin only)
 */
router.post('/', authorize('admin'), async (req, res, next) => {
  try {
    const { name, email, role, password } = req.body

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required',
      })
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email format',
      })
    }

    // Password strength validation
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long',
      })
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() })
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      })
    }

    // Hash password
    const salt = await bcrypt.genSalt(10)
    const passwordHash = await bcrypt.hash(password, salt)

    // Create user
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      role: role || 'member',
      passwordHash,
    })

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: user,
    })
  } catch (err) {
    next(err)
  }
})

/**
 * PUT /api/users/:id
 * Update user (admin only)
 */
router.put('/:id', authorize('admin'), async (req, res, next) => {
  try {
    const { name, role, email } = req.body

    const updateData = {}
    if (name) updateData.name = name
    if (role) updateData.role = role
    if (email) updateData.email = email.toLowerCase()

    // If email is being changed, check for duplicates
    if (email) {
      const existingUser = await User.findOne({
        email: email.toLowerCase(),
        _id: { $ne: req.params.id },
      })
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'Email already exists',
        })
      }
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-passwordHash')

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }

    res.json({
      success: true,
      message: 'User updated successfully',
      data: user,
    })
  } catch (err) {
    next(err)
  }
})

/**
 * DELETE /api/users/:id
 * Delete user (admin only)
 */
router.delete('/:id', authorize('admin'), async (req, res, next) => {
  try {
    // Prevent admin from deleting themselves
    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account',
      })
    }

    const user = await User.findByIdAndDelete(req.params.id)
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }

    res.json({
      success: true,
      message: 'User deleted successfully',
    })
  } catch (err) {
    next(err)
  }
})

module.exports = router

const express = require('express')
const bcrypt = require('bcryptjs')
const User = require('../models/User')
const { generateToken, setAuthCookie, clearAuthCookie } = require('../utils/jwt')
const { authenticate } = require('../middleware/auth')

const router = express.Router()

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body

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
        message: 'Email already registered',
      })
    }

    // Hash password
    const salt = await bcrypt.genSalt(10)
    const passwordHash = await bcrypt.hash(password, salt)

    // Create user (default role is 'member' unless specified)
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: role || 'member', // Allow role to be set during registration
    })

    // Generate JWT token
    const token = generateToken({ userId: user._id, role: user.role })

    // Set HTTP-only cookie
    setAuthCookie(res, token)

    // Return user data (passwordHash excluded by toJSON)
    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user,
        token, // Also return token in body for non-browser clients
      },
    })
  } catch (err) {
    next(err)
  }
})

/**
 * POST /api/auth/login
 * Login user
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      })
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() })
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      })
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash)
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      })
    }

    // Generate JWT token
    const token = generateToken({ userId: user._id, role: user.role })

    // Set HTTP-only cookie
    setAuthCookie(res, token)

    // Return user data (passwordHash excluded by toJSON)
    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user,
        token, // Also return token in body for non-browser clients
      },
    })
  } catch (err) {
    next(err)
  }
})

/**
 * POST /api/auth/logout
 * Logout user (clear cookie)
 */
router.post('/logout', (req, res) => {
  clearAuthCookie(res)
  res.json({
    success: true,
    message: 'Logout successful',
  })
})

/**
 * GET /api/auth/me
 * Get current authenticated user
 */
router.get('/me', authenticate, (req, res) => {
  res.json({
    success: true,
    data: req.user,
  })
})

/**
 * PUT /api/auth/me
 * Update current user's profile
 */
router.put('/me', authenticate, async (req, res, next) => {
  try {
    const { name } = req.body

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Name is required',
      })
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name },
      { new: true, runValidators: true }
    ).select('-passwordHash')

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user,
    })
  } catch (err) {
    next(err)
  }
})

/**
 * PUT /api/auth/change-password
 * Change current user's password
 */
router.put('/change-password', authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body

    // Validation
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required',
      })
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long',
      })
    }

    // Get user with password hash
    const user = await User.findById(req.user._id)

    // Verify current password
    const isPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      })
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10)
    const passwordHash = await bcrypt.hash(newPassword, salt)

    // Update password
    user.passwordHash = passwordHash
    await user.save()

    res.json({
      success: true,
      message: 'Password changed successfully',
    })
  } catch (err) {
    next(err)
  }
})

module.exports = router

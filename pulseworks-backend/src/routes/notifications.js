const express = require('express')
const Notification = require('../models/Notification')
const { authenticate } = require('../middleware/auth')

const router = express.Router()

// All notification routes require authentication
router.use(authenticate)

/**
 * GET /api/notifications
 * Get user's notifications
 */
router.get('/', async (req, res, next) => {
  try {
    const { unreadOnly = false, limit = 50 } = req.query

    const filter = { recipient: req.user._id }
    if (unreadOnly === 'true') {
      filter.isRead = false
    }

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .populate('sender', 'name role')
      .lean()

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    })

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
      },
    })
  } catch (err) {
    next(err)
  }
})

/**
 * PUT /api/notifications/:id/read
 * Mark notification as read
 */
router.put('/:id/read', async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true, readAt: new Date() },
      { new: true }
    )

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      })
    }

    res.json({
      success: true,
      data: notification,
    })
  } catch (err) {
    next(err)
  }
})

/**
 * PUT /api/notifications/read-all
 * Mark all notifications as read
 */
router.put('/read-all', async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true, readAt: new Date() }
    )

    res.json({
      success: true,
      message: `Marked ${result.modifiedCount} notifications as read`,
    })
  } catch (err) {
    next(err)
  }
})

/**
 * DELETE /api/notifications/:id
 * Delete notification
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      recipient: req.user._id,
    })

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      })
    }

    res.json({
      success: true,
      message: 'Notification deleted',
    })
  } catch (err) {
    next(err)
  }
})

/**
 * DELETE /api/notifications
 * Delete all read notifications
 */
router.delete('/', async (req, res, next) => {
  try {
    const result = await Notification.deleteMany({
      recipient: req.user._id,
      isRead: true,
    })

    res.json({
      success: true,
      message: `Deleted ${result.deletedCount} notifications`,
    })
  } catch (err) {
    next(err)
  }
})

module.exports = router

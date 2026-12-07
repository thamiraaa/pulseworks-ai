const express = require('express')
const Activity = require('../models/Activity')
const { authenticate } = require('../middleware/auth')
const { getOnlineUsers } = require('../services/socketService')

const router = express.Router()

// All activity routes require authentication
router.use(authenticate)

/**
 * GET /api/activity
 * Get workspace activity feed
 */
router.get('/', async (req, res, next) => {
  try {
    const { limit = 50, type } = req.query

    const filter = {}
    if (type) filter.type = type

    const activities = await Activity.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean()

    res.json({
      success: true,
      data: activities,
    })
  } catch (err) {
    next(err)
  }
})

/**
 * GET /api/activity/stats
 * Get activity statistics
 */
router.get('/stats', async (req, res, next) => {
  try {
    const totalActivities = await Activity.countDocuments()
    
    const activityByType = await Activity.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
        },
      },
    ])

    const recentActivities = await Activity.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .lean()

    const onlineUsers = getOnlineUsers()

    res.json({
      success: true,
      data: {
        totalActivities,
        activityByType,
        recentActivities,
        onlineUsersCount: onlineUsers.length,
        onlineUsers,
      },
    })
  } catch (err) {
    next(err)
  }
})

/**
 * DELETE /api/activity/:id
 * Delete activity (admin only)
 */
router.delete('/:id', async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can delete activities',
      })
    }

    await Activity.findByIdAndDelete(req.params.id)

    res.json({
      success: true,
      message: 'Activity deleted',
    })
  } catch (err) {
    next(err)
  }
})

module.exports = router

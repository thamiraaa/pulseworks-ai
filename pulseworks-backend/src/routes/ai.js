const express = require('express')
const Task = require('../models/Task')
const { authenticate, authorize } = require('../middleware/auth')
const { aiRateLimiter } = require('../middleware/rateLimiter')
const {
  generateTaskSummary,
  generateTaskSuggestions,
  generateFallbackSummary,
} = require('../services/aiService')

const router = express.Router()

// All AI routes require authentication and are rate-limited
router.use(authenticate)
router.use(aiRateLimiter)

/**
 * POST /api/ai/summarize/:taskId
 * Generate AI summary for a specific task
 */
router.post('/summarize/:taskId', authorize('admin', 'member'), async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId)

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      })
    }

    // Generate AI summary
    let summaryData
    try {
      summaryData = await generateTaskSummary(task)
    } catch (aiError) {
      console.warn('OpenAI unavailable, using fallback:', aiError.message)
      summaryData = generateFallbackSummary(task)
    }

    // Update task with AI summary
    task.aiSummary = {
      text: summaryData.text,
      generatedAt: new Date(),
      generatedBy: req.user._id,
      model: summaryData.model,
    }

    await task.save()

    res.json({
      success: true,
      message: 'Summary generated successfully',
      data: {
        summary: task.aiSummary,
        usage: summaryData.usage,
      },
    })
  } catch (err) {
    next(err)
  }
})

/**
 * POST /api/ai/suggest
 * Get AI suggestions for task creation
 */
router.post('/suggest', authorize('admin', 'member'), async (req, res, next) => {
  try {
    const { description } = req.body

    if (!description || description.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Description must be at least 10 characters',
      })
    }

    let suggestions
    try {
      suggestions = await generateTaskSuggestions(description)
    } catch (aiError) {
      console.warn('AI suggestions unavailable:', aiError.message)
      // Provide basic fallback suggestions
      suggestions = {
        title: description.substring(0, 50),
        priority: 'medium',
        estimatedTime: 'To be determined',
      }
    }

    res.json({
      success: true,
      data: suggestions,
    })
  } catch (err) {
    next(err)
  }
})

/**
 * POST /api/ai/batch-summarize
 * Generate summaries for multiple tasks
 */
router.post('/batch-summarize', authorize('admin'), async (req, res, next) => {
  try {
    const { taskIds } = req.body

    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'taskIds must be a non-empty array',
      })
    }

    if (taskIds.length > 10) {
      return res.status(400).json({
        success: false,
        message: 'Maximum 10 tasks can be summarized at once',
      })
    }

    const tasks = await Task.find({ _id: { $in: taskIds } })

    const results = await Promise.allSettled(
      tasks.map(async (task) => {
        try {
          const summaryData = await generateTaskSummary(task)
          task.aiSummary = {
            text: summaryData.text,
            generatedAt: new Date(),
            generatedBy: req.user._id,
            model: summaryData.model,
          }
          await task.save()
          return { taskId: task._id, success: true, summary: task.aiSummary }
        } catch (error) {
          const fallback = generateFallbackSummary(task)
          task.aiSummary = {
            text: fallback.text,
            generatedAt: new Date(),
            generatedBy: req.user._id,
            model: fallback.model,
          }
          await task.save()
          return { taskId: task._id, success: true, summary: task.aiSummary }
        }
      })
    )

    const summaries = results.map((result) =>
      result.status === 'fulfilled' ? result.value : { success: false, error: result.reason.message }
    )

    res.json({
      success: true,
      message: `Processed ${summaries.length} tasks`,
      data: summaries,
    })
  } catch (err) {
    next(err)
  }
})

/**
 * DELETE /api/ai/summary/:taskId
 * Remove AI summary from a task
 */
router.delete('/summary/:taskId', authorize('admin', 'member'), async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId)

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      })
    }

    task.aiSummary = undefined
    await task.save()

    res.json({
      success: true,
      message: 'AI summary removed',
    })
  } catch (err) {
    next(err)
  }
})

/**
 * GET /api/ai/stats
 * Get AI usage statistics (admin only)
 */
router.get('/stats', authorize('admin'), async (req, res, next) => {
  try {
    const totalTasks = await Task.countDocuments()
    const tasksWithSummary = await Task.countDocuments({ 'aiSummary.text': { $exists: true } })

    const recentSummaries = await Task.find({ 'aiSummary.text': { $exists: true } })
      .sort({ 'aiSummary.generatedAt': -1 })
      .limit(10)
      .select('title aiSummary')

    res.json({
      success: true,
      data: {
        totalTasks,
        tasksWithSummary,
        summaryPercentage: totalTasks > 0 ? ((tasksWithSummary / totalTasks) * 100).toFixed(2) : 0,
        recentSummaries,
      },
    })
  } catch (err) {
    next(err)
  }
})

module.exports = router

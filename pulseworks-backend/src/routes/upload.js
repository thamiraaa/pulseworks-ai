const express = require('express')
const upload = require('../middleware/upload')
const Task = require('../models/Task')
const cloudinary = require('../config/cloudinary')

const router = express.Router()

// POST /api/upload/:taskId — upload image attachment to a task
router.post('/:taskId', upload.single('attachment'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' })

    const task = await Task.findById(req.params.taskId)
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' })

    task.attachments.push({
      url: req.file.path,
      publicId: req.file.filename,
      originalName: req.file.originalname,
    })

    await task.save()
    res.status(201).json({ success: true, data: task.attachments })
  } catch (err) {
    if (err.message === 'Only image files are allowed') {
      err.status = 400
    }
    if (err.code === 'LIMIT_FILE_SIZE') {
      err.status = 400
      err.message = 'File size exceeds 5MB limit'
    }
    next(err)
  }
})

// DELETE /api/upload/:taskId/:publicId — remove an attachment
router.delete('/:taskId/:publicId', async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId)
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' })

    const publicId = decodeURIComponent(req.params.publicId)
    await cloudinary.uploader.destroy(publicId)

    task.attachments = task.attachments.filter((a) => a.publicId !== publicId)
    await task.save()

    res.json({ success: true, message: 'Attachment deleted' })
  } catch (err) {
    next(err)
  }
})

module.exports = router

const express = require('express')
const upload = require('../middleware/upload')
const Task = require('../models/Task')
const cloudinary = require('../config/cloudinary')
const { authenticate, authorize } = require('../middleware/auth')

const router = express.Router()

// All upload routes require authentication
router.use(authenticate)

function uploadBufferToCloudinary(buffer, originalname) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'pulseworks/attachments',
        allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
        resource_type: 'image',
        use_filename: true,
        unique_filename: true,
        filename_override: originalname,
      },
      (error, result) => {
        if (error) return reject(error)
        resolve(result)
      }
    )
    stream.end(buffer)
  })
}

// POST /api/upload/:taskId — upload image attachment to a task
router.post(
  '/:taskId',
  authorize('admin', 'member'),
  upload.single('attachment'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' })
      }

      const task = await Task.findById(req.params.taskId)
      if (!task) {
        return res.status(404).json({ success: false, message: 'Task not found' })
      }

      const uploaded = await uploadBufferToCloudinary(req.file.buffer, req.file.originalname)
      const secureUrl = uploaded.secure_url || uploaded.url

      if (!secureUrl || !secureUrl.startsWith('https://')) {
        return res.status(502).json({
          success: false,
          message: 'Cloud upload did not return a secure HTTPS URL',
        })
      }

      task.attachments.push({
        url: secureUrl,
        publicId: uploaded.public_id,
        originalName: req.file.originalname,
      })

      await task.save()
      res.status(201).json({ success: true, data: task.attachments })
    } catch (err) {
      next(err)
    }
  }
)

// DELETE /api/upload/:taskId/:publicId — remove an attachment
router.delete('/:taskId/:publicId', authorize('admin', 'member'), async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.taskId)
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' })
    }

    const publicId = decodeURIComponent(req.params.publicId)
    await cloudinary.uploader.destroy(publicId)

    task.attachments = task.attachments.filter((a) => a.publicId !== publicId)
    await task.save()

    res.json({ success: true, message: 'Attachment deleted', data: task.attachments })
  } catch (err) {
    next(err)
  }
})

module.exports = router

import { Router } from 'express'
import fs from 'node:fs/promises'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { requireAdmin } from '../middleware/adminAuth.js'
import { getAdminSettings, updateAdminSettings } from '../controllers/settingsController.js'
import { uploadQrImage } from '../middleware/upload.js'
import WebsiteSettings from '../models/websiteSettings.js'
import Payment from '../models/payment.js'
import BirthdayGift from '../models/birthdayGift.js'

const router = Router()

router.use(requireAdmin)

router.get('/settings', asyncHandler(getAdminSettings))
router.put('/settings', asyncHandler(updateAdminSettings))

router.post('/qr', uploadQrImage, asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No QR image uploaded' })
  }
  const url = `/uploads/${req.file.filename}`
  const bytes = await fs.readFile(req.file.path)
  const dataUrl = `data:${req.file.mimetype};base64,${bytes.toString('base64')}`

  const settings = await WebsiteSettings.getSingleton()
  settings.qrImageUrl = url
  settings.qrImageDataUrl = dataUrl
  await settings.save()

  res.set('Cache-Control', 'no-store')
  res.json({ success: true, data: { qrImageUrl: url, effectiveQrUrl: dataUrl, settings } })
}))

router.get('/payments', asyncHandler(async (req, res) => {
  const payments = await Payment.find()
    .sort({ createdAt: -1 })
    .limit(200)
    .populate('giftId', 'recipientName senderName slug shareSlug isPublished createdAt')
    .lean()

  res.json({ success: true, count: payments.length, data: payments })
}))

router.get('/links', asyncHandler(async (req, res) => {
  const gifts = await BirthdayGift.find({ isPublished: true, shareSlug: { $ne: null } })
    .sort({ publishedAt: -1, createdAt: -1 })
    .select('recipientName senderName slug shareSlug isPublished publishedAt paidAmount paymentId paymentOrderId createdAt')
    .limit(300)
    .lean()

  res.json({ success: true, count: gifts.length, data: gifts })
}))

export default router

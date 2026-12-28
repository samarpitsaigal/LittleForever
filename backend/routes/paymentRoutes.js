import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler.js'
import {
  createOrder,
  createQrCode,
  getPaymentStatus,
  verifyPayment,
  recordPaymentFailure,
  razorpayWebhook,
} from '../controllers/paymentController.js'

const router = Router()

router.post('/create-order', asyncHandler(createOrder))
router.post('/create-qr', asyncHandler(createQrCode))
router.get('/status', asyncHandler(getPaymentStatus))
router.post('/verify', asyncHandler(verifyPayment))
router.post('/failed', asyncHandler(recordPaymentFailure))
// Webhook is mounted with raw body in server.js; this handler expects req.rawBody.
router.post('/webhook', asyncHandler(razorpayWebhook))

export default router

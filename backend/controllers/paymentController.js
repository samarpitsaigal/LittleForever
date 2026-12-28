import crypto from 'node:crypto'
import Razorpay from 'razorpay'
import BirthdayGift from '../models/birthdayGift.js'
import Payment from '../models/payment.js'
import WebsiteSettings from '../models/websiteSettings.js'
import { generateShareSlug } from '../utils/shareSlug.js'

function getRazorpay() {
  const key_id = process.env.RAZORPAY_KEY_ID
  const key_secret = process.env.RAZORPAY_KEY_SECRET
  if (!key_id || !key_secret) return null
  return new Razorpay({ key_id, key_secret })
}

function getPublicBaseUrl(req) {
  const configured = (process.env.PUBLIC_SITE_URL || process.env.CLIENT_ORIGIN || '')
    .split(',')[0]
    .trim()
  if (configured) return configured.replace(/\/$/, '')
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https'
  const host = req.get('x-forwarded-host') || req.get('host')
  return `${proto}://${host}`
}

function buildShareUrl(req, shareSlug) {
  return `${getPublicBaseUrl(req)}/m/${encodeURIComponent(shareSlug)}`
}

function safeEqualHex(a, b) {
  const x = Buffer.from(String(a || ''), 'utf8')
  const y = Buffer.from(String(b || ''), 'utf8')
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

function verifyOrderSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!secret) return false
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex')
  return safeEqualHex(expected, razorpay_signature)
}

async function getPaymentAmountSettings() {
  const settings = await WebsiteSettings.getSingleton()
  const priceRupees = settings.discountedPrice != null ? settings.discountedPrice : settings.giftPrice
  const amount = Math.round(Number(priceRupees) * 100)
  return { settings, priceRupees, amount }
}

function getOwnerToken(req) {
  return req.header('x-owner-token') || req.body?.ownerToken || ''
}

async function ensureOwnedGift(giftId, req, res) {
  if (!giftId || !/^[a-fA-F0-9]{24}$/.test(String(giftId))) {
    res.status(400).json({ success: false, message: 'A valid giftId is required' })
    return null
  }
  const gift = await BirthdayGift.findById(giftId).select('+ownerTokenHash')
  if (!gift) {
    res.status(404).json({ success: false, message: 'Gift not found' })
    return null
  }
  if (!gift.matchOwnerToken(getOwnerToken(req))) {
    res.status(401).json({ success: false, message: 'Only the gift creator can perform this action' })
    return null
  }
  return gift
}

async function ensureUniqueShareSlug() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const shareSlug = generateShareSlug(12)
    const exists = await BirthdayGift.exists({ shareSlug })
    if (!exists) return shareSlug
  }
  throw new Error('Could not generate a unique share link. Please try again.')
}

async function publishGiftForPayment(gift, payment, { paymentId, signature }) {
  if (gift.shareSlug && gift.isPublished) {
    return gift
  }

  const shareSlug = await ensureUniqueShareSlug()
  gift.shareSlug = shareSlug
  gift.isPublished = true
  gift.publishedAt = gift.publishedAt || new Date()
  gift.paymentOrderId = payment.razorpayOrderId
  gift.paymentId = paymentId || gift.paymentId
  gift.paidAmount = payment.amount
  await gift.save()

  if (paymentId) payment.razorpayPaymentId = paymentId
  if (signature) payment.razorpaySignature = signature
  payment.status = 'paid'
  payment.verifiedAt = new Date()
  payment.paidAt = payment.paidAt || new Date()
  payment.failureReason = ''
  await payment.save()

  return gift
}

export async function createOrder(req, res) {
  const { giftId, giftType = 'birthday' } = req.body || {}

  if (giftType !== 'birthday') {
    return res.status(400).json({ success: false, message: 'Unsupported gift type' })
  }

  const gift = await ensureOwnedGift(giftId, req, res)
  if (!gift) return

  const { settings, amount } = await getPaymentAmountSettings()
  if (!settings.purchasesEnabled) {
    return res.status(403).json({ success: false, message: 'Purchases are currently disabled. Please try again later.' })
  }
  // Idempotent: if already paid/published, return the existing share link.
  if (gift.isPublished && gift.shareSlug) {
    return res.json({
      success: true,
      data: {
        alreadyPaid: true,
        shareSlug: gift.shareSlug,
        shareUrl: buildShareUrl(req, gift.shareSlug),
      },
    })
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid gift price configuration' })
  }

  const rz = getRazorpay()
  if (!rz) {
    return res.status(503).json({ success: false, message: 'Razorpay payment gateway is not configured yet. Please contact support.' })
  }

  const receipt = `lf_${String(gift._id).slice(-10)}_${Date.now().toString(36)}`.slice(0, 40)
  const order = await rz.orders.create({
    amount,
    currency: settings.currency || 'INR',
    receipt,
    notes: {
      giftId: String(gift._id),
      giftType: 'birthday',
      recipientName: String(gift.recipientName || '').slice(0, 50),
    },
  })

  const payment = await Payment.create({
    giftType: 'birthday',
    giftId: gift._id,
    method: 'razorpay',
    razorpayOrderId: order.id,
    amount: order.amount,
    currency: order.currency || settings.currency || 'INR',
    status: 'created',
    receipt,
    notes: { giftSlug: gift.slug },
  })

  res.status(201).json({
    success: true,
    data: {
      keyId: process.env.RAZORPAY_KEY_ID,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency || settings.currency || 'INR',
      paymentId: payment._id,
      giftId: String(gift._id),
      prefill: { name: gift.senderName || '' },
      notes: { giftId: String(gift._id) },
    },
  })
}

export async function verifyPayment(req, res) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, giftId } = req.body || {}

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ success: false, message: 'Missing payment verification details' })
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id })
  if (!payment) {
    return res.status(404).json({ success: false, message: 'Payment order not found' })
  }

  if (giftId && String(payment.giftId) !== String(giftId)) {
    return res.status(400).json({ success: false, message: 'Payment does not match this gift' })
  }

  const gift = await ensureOwnedGift(payment.giftId, req, res)
  if (!gift) return

  // Idempotent: if already verified/published, return the link.
  if (payment.status === 'paid' && gift.isPublished && gift.shareSlug) {
    return res.json({
      success: true,
      data: {
        verified: true,
        shareSlug: gift.shareSlug,
        shareUrl: buildShareUrl(req, gift.shareSlug),
        paymentStatus: payment.status,
      },
    })
  }

  if (!verifyOrderSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature })) {
    payment.status = 'failed'
    payment.failureReason = 'Invalid payment signature'
    payment.razorpayPaymentId = String(razorpay_payment_id)
    await payment.save()
    return res.status(400).json({ success: false, message: 'Payment verification failed' })
  }

  // Confirm payment state with Razorpay API (never trust frontend alone).
  const rz = getRazorpay()
  if (!rz) {
    return res.status(503).json({ success: false, message: 'Payment gateway is not configured on server' })
  }

  const rpPayment = await rz.payments.fetch(String(razorpay_payment_id))
  const amountMatches = Number(rpPayment.amount) === Number(payment.amount)
  const currencyMatches = String(rpPayment.currency || '').toUpperCase() === String(payment.currency || 'INR').toUpperCase()
  const orderMatches = String(rpPayment.order_id) === String(payment.razorpayOrderId)
  const captured = rpPayment.status === 'captured'

  if (!amountMatches || !currencyMatches || !orderMatches || !captured) {
    payment.status = 'failed'
    payment.failureReason = `Payment not captured or mismatched (status=${rpPayment.status || 'unknown'})`
    payment.razorpayPaymentId = String(razorpay_payment_id)
    await payment.save()
    return res.status(400).json({ success: false, message: 'Payment could not be verified' })
  }

  await publishGiftForPayment(gift, payment, {
    paymentId: String(razorpay_payment_id),
    signature: String(razorpay_signature),
  })

  res.json({
    success: true,
    data: {
      verified: true,
      shareSlug: gift.shareSlug,
      shareUrl: buildShareUrl(req, gift.shareSlug),
      paymentStatus: 'paid',
    },
  })
}

export async function recordPaymentFailure(req, res) {
  const { razorpay_order_id, reason } = req.body || {}
  if (!razorpay_order_id) {
    return res.status(400).json({ success: false, message: 'razorpay_order_id is required' })
  }
  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id })
  if (!payment) {
    return res.status(404).json({ success: false, message: 'Payment order not found' })
  }

  const gift = await ensureOwnedGift(payment.giftId, req, res)
  if (!gift) return

  if (payment.status !== 'paid') {
    payment.status = 'failed'
    payment.failureReason = String(reason || 'Payment failed or cancelled').slice(0, 300)
    await payment.save()
  }
  res.json({ success: true })
}

export async function createQrCode(req, res) {
  const { giftId } = req.body || {}
  if (!giftId) {
    return res.status(400).json({ success: false, message: 'giftId is required' })
  }

  const gift = await ensureOwnedGift(giftId, req, res)
  if (!gift) return

  const { settings, amount } = await getPaymentAmountSettings()
  if (!settings.purchasesEnabled) {
    return res.status(403).json({ success: false, message: 'Purchases are currently disabled. Please try again later.' })
  }
  if (gift.isPublished && gift.shareSlug) {
    return res.json({
      success: true,
      data: { alreadyPaid: true, shareSlug: gift.shareSlug, shareUrl: buildShareUrl(req, gift.shareSlug) },
    })
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid gift price configuration' })
  }

  const rz = getRazorpay()
  if (!rz) {
    return res.status(503).json({ success: false, message: 'Razorpay payment gateway is not configured yet. Please contact support.' })
  }

  // Reuse a recent open QR for the same gift/amount to avoid creating many unused QRs.
  const existing = await Payment.findOne({
    giftId: gift._id,
    method: 'razorpay_qr',
    status: 'created',
    amount,
    currency: settings.currency || 'INR',
    createdAt: { $gte: new Date(Date.now() - 15 * 60 * 1000) },
  }).sort({ createdAt: -1 })
  if (existing?.notes?.qrImageUrl) {
    return res.json({
      success: true,
      data: {
        qrCodeId: existing.razorpayQrCodeId,
        qrImageUrl: existing.notes.qrImageUrl,
        amount: existing.amount,
        currency: existing.currency,
        paymentId: existing._id,
        giftId: String(gift._id),
      },
    })
  }

  const closeBy = Math.floor(Date.now() / 1000) + 15 * 60
  const qr = await rz.qrCode.create({
    type: 'upi_qr',
    name: `LittleForever ${String(gift._id).slice(-6)}`,
    usage: 'single_use',
    fixed_amount: true,
    payment_amount: amount,
    description: `LittleForever gift for ${String(gift.recipientName || 'someone special').slice(0, 40)}`,
    close_by: closeBy,
    notes: { giftId: String(gift._id), giftType: 'birthday' },
  })

  const payment = await Payment.create({
    giftType: 'birthday',
    giftId: gift._id,
    method: 'razorpay_qr',
    razorpayQrCodeId: String(qr.id),
    amount,
    currency: settings.currency || 'INR',
    status: 'created',
    notes: { giftSlug: gift.slug, qrImageUrl: qr.image_url, qrShortUrl: qr.short_url || '' },
  })

  res.status(201).json({
    success: true,
    data: {
      qrCodeId: qr.id,
      qrImageUrl: qr.image_url,
      amount,
      currency: settings.currency || 'INR',
      paymentId: payment._id,
      giftId: String(gift._id),
    },
  })
}

export async function getPaymentStatus(req, res) {
  const { giftId, qrCodeId, orderId } = req.query || {}
  if (!giftId) {
    return res.status(400).json({ success: false, message: 'giftId is required' })
  }

  const gift = await ensureOwnedGift(giftId, req, res)
  if (!gift) return

  if (gift.isPublished && gift.shareSlug) {
    return res.json({
      success: true,
      data: { paid: true, shareSlug: gift.shareSlug, shareUrl: buildShareUrl(req, gift.shareSlug), status: 'paid' },
    })
  }

  const filter = { giftId: gift._id }
  if (qrCodeId) filter.razorpayQrCodeId = String(qrCodeId)
  if (orderId) filter.razorpayOrderId = String(orderId)

  const payment = await Payment.findOne(filter).sort({ createdAt: -1 })
  if (!payment) {
    return res.json({ success: true, data: { paid: false, status: 'not_found' } })
  }

  // For QR payments, also poll Razorpay directly (webhook may be delayed/missing).
  if (payment.method === 'razorpay_qr' && payment.status !== 'paid' && payment.razorpayQrCodeId) {
    const rz = getRazorpay()
    if (rz) {
      try {
        const qr = await rz.qrCode.fetch(payment.razorpayQrCodeId)
        const paymentsResp = await rz.qrCode.fetchAllPayments(payment.razorpayQrCodeId, { count: 10 })
        const items = paymentsResp?.items || paymentsResp || []
        const captured = items.find((p) => p?.status === 'captured' && Number(p.amount) === Number(payment.amount))
        if (captured) {
          await publishGiftForPayment(gift, payment, { paymentId: String(captured.id), signature: '' })
        }
      } catch {
        // Polling is best-effort; webhook/next poll can still confirm.
      }
    }
  }

  const freshGift = await BirthdayGift.findById(gift._id)
  if (freshGift?.isPublished && freshGift.shareSlug) {
    return res.json({
      success: true,
      data: { paid: true, shareSlug: freshGift.shareSlug, shareUrl: buildShareUrl(req, freshGift.shareSlug), status: 'paid' },
    })
  }

  res.json({ success: true, data: { paid: false, status: payment.status } })
}

export async function razorpayWebhook(req, res) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET
  if (!secret) {
    return res.status(503).json({ success: false, message: 'Webhook not configured' })
  }

  const signature = req.header('x-razorpay-signature') || ''
  const rawBody = req.rawBody
  if (!rawBody) {
    return res.status(400).json({ success: false, message: 'Missing raw body for webhook verification' })
  }

  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
  if (!safeEqualHex(expected, signature)) {
    return res.status(400).json({ success: false, message: 'Invalid webhook signature' })
  }

  const event = req.body || {}
  const eventName = String(event.event || '')
  const paymentEntity = event?.payload?.payment?.entity || null
  const qrEntity = event?.payload?.qr_code?.entity || null
  const orderEntity = event?.payload?.order?.entity || null
  const orderId = paymentEntity?.order_id || orderEntity?.id || null
  const qrCodeId = paymentEntity?.notes?.razorpay_qr_id || qrEntity?.id || null

  let payment = null
  if (orderId) payment = await Payment.findOne({ razorpayOrderId: orderId })
  if (!payment && qrCodeId) payment = await Payment.findOne({ razorpayQrCodeId: String(qrCodeId) })

  if (payment) {
    if (!payment.webhookEvents.includes(eventName)) {
      payment.webhookEvents.push(eventName)
    }

    const capturedEntity = eventName === 'qr_code.credited' ? qrEntity : paymentEntity
    const captured = eventName === 'payment.captured' || eventName === 'order.paid' || eventName === 'qr_code.credited'

    if (captured) {
      const gift = await BirthdayGift.findById(payment.giftId)
      const amountMatches = capturedEntity
        ? Number(capturedEntity.amount || capturedEntity.payment_amount || payment.amount) === Number(payment.amount)
        : true
      const matches =
        (payment.razorpayOrderId && orderId && String(orderId) === String(payment.razorpayOrderId)) ||
        (payment.razorpayQrCodeId && qrCodeId && String(qrCodeId) === String(payment.razorpayQrCodeId)) ||
        eventName === 'order.paid'

      if (gift && amountMatches && matches && (!gift.isPublished || !gift.shareSlug)) {
        await publishGiftForPayment(gift, payment, {
          paymentId: String(paymentEntity?.id || capturedEntity?.id || ''),
          signature: '',
        })
      } else if (payment.status !== 'paid') {
        payment.status = 'paid'
        payment.paidAt = payment.paidAt || new Date()
        await payment.save()
      }
    } else if (eventName === 'payment.failed' && payment.status !== 'paid') {
      payment.status = 'failed'
      payment.failureReason = String(paymentEntity?.error_description || 'Payment failed').slice(0, 300)
      await payment.save()
    } else {
      await payment.save()
    }
  }

  // Always 200 for verified webhooks to avoid noisy retries.
  res.json({ success: true, received: true })
}

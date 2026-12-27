import WebsiteSettings from '../models/websiteSettings.js'

function normalizePrice(value) {
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n * 100) / 100
}

export async function getPublicSettings(req, res) {
  const settings = await WebsiteSettings.getSingleton()
  const price = settings.discountedPrice != null ? settings.discountedPrice : settings.giftPrice
  res.set('Cache-Control', 'no-store')
  res.json({
    success: true,
    data: {
      giftPrice: settings.giftPrice,
      discountedPrice: settings.discountedPrice,
      effectivePrice: price,
      purchasesEnabled: settings.purchasesEnabled,
      currency: settings.currency || 'INR',
      paymentMode: 'razorpay',
    },
  })
}

export async function getAdminSettings(req, res) {
  const settings = await WebsiteSettings.getSingleton()
  const siteOrigin = String(process.env.PUBLIC_SITE_URL || process.env.CLIENT_ORIGIN || '').replace(/\/$/, '')
  res.set('Cache-Control', 'no-store')
  res.json({
    success: true,
    data: {
      ...settings.toObject(),
      fallbackQrUrl: siteOrigin ? `${siteOrigin}/qr/payment-qr.jpeg` : null,
    },
  })
}

export async function updateAdminSettings(req, res) {
  const settings = await WebsiteSettings.getSingleton()
  const body = req.body || {}

  if (body.giftPrice !== undefined) {
    const price = normalizePrice(body.giftPrice)
    if (price == null) return res.status(400).json({ success: false, message: 'giftPrice must be a valid non-negative number' })
    settings.giftPrice = price
  }

  if (body.discountedPrice !== undefined) {
    if (body.discountedPrice === null || body.discountedPrice === '') {
      settings.discountedPrice = null
    } else {
      const price = normalizePrice(body.discountedPrice)
      if (price == null) return res.status(400).json({ success: false, message: 'discountedPrice must be a valid non-negative number' })
      settings.discountedPrice = price
    }
  }

  if (body.purchasesEnabled !== undefined) {
    settings.purchasesEnabled = Boolean(body.purchasesEnabled)
  }

  if (body.currency !== undefined) {
    const currency = String(body.currency || '').trim().toUpperCase()
    if (!/^[A-Z]{3}$/.test(currency)) return res.status(400).json({ success: false, message: 'currency must be a 3-letter code' })
    settings.currency = currency
  }

  if (body.paymentMode !== undefined && body.paymentMode !== 'razorpay') {
    return res.status(400).json({
      success: false,
      message: 'Only verified Razorpay checkout is supported. Manual QR confirmation that issues links without payment has been removed.',
    })
  }
  // Never allow an unverified payment mode to publish links.
  settings.paymentMode = 'razorpay'

  if (body.qrImageUrl !== undefined) {
    const url = String(body.qrImageUrl || '').trim()
    if (url && !/^(\/|https?:\/\/|data:image\/)/i.test(url)) {
      return res.status(400).json({ success: false, message: 'qrImageUrl must be a relative path or http(s) URL' })
    }
    // Only clear the stored upload when the admin explicitly changes the URL field.
    if (url !== settings.qrImageUrl) {
      settings.qrImageDataUrl = null
    }
    settings.qrImageUrl = url || '/qr/payment-qr.png'
  }

  await settings.save()
  res.set('Cache-Control', 'no-store')
  res.json({ success: true, data: settings })
}

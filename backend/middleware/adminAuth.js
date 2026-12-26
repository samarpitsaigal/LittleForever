import crypto from 'node:crypto'

function safeEqual(a, b) {
  const x = Buffer.from(String(a || ''))
  const y = Buffer.from(String(b || ''))
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

export function requireAdmin(req, res, next) {
  const configured = process.env.ADMIN_PANEL_KEY
  if (!configured) {
    return res.status(503).json({
      success: false,
      message: 'Admin panel is not configured. Set ADMIN_PANEL_KEY on the server.',
    })
  }

  const provided = req.header('x-admin-key') || ''
  if (!safeEqual(provided, configured)) {
    return res.status(401).json({ success: false, message: 'Unauthorized' })
  }

  next()
}

const WINDOW_MS = 10 * 60 * 1000
const MAX_ATTEMPTS = 10

const attempts = new Map()

setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of attempts.entries()) {
    if (now - entry.first > WINDOW_MS) {
      attempts.delete(key)
    }
  }
}, WINDOW_MS).unref?.()

export function unlockRateLimiter(req, res, next) {
  const key = `${req.ip}:${req.params.slug || ''}`
  const now = Date.now()
  const entry = attempts.get(key)

  if (!entry || now - entry.first > WINDOW_MS) {
    attempts.set(key, { first: now, count: 1 })
    return next()
  }

  entry.count += 1

  if (entry.count > MAX_ATTEMPTS) {
    const retryAfterMs = WINDOW_MS - (now - entry.first)
    const retryAfterMin = Math.max(1, Math.ceil(retryAfterMs / 60000))
    res.set('Retry-After', String(Math.ceil(retryAfterMs / 1000)))
    return res.status(429).json({
      success: false,
      message: `Too many attempts. Please try again in ${retryAfterMin} minute(s).`,
    })
  }

  next()
}

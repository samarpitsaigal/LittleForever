import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'

import { connectDB } from './config/db.js'
import BirthdayGift from './models/birthdayGift.js'
import birthdayRoutes from './routes/birthdayRoutes.js'
import anniversaryRoutes from './routes/anniversaryRoutes.js'
import apologyRoutes from './routes/apologyRoutes.js'
import paymentRoutes from './routes/paymentRoutes.js'
import settingsRoutes from './routes/settingsRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'
import { uploadDir } from './middleware/upload.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 2000

app.set('trust proxy', 1)

const allowedOrigins = [process.env.CLIENT_ORIGIN, process.env.ADMIN_ORIGIN]
  .filter(Boolean)
  .flatMap((value) => value.split(','))
  .map((origin) => origin.trim())
  .filter(Boolean)

const corsOptions = {
  credentials: true,
  allowedHeaders: ['Content-Type', 'x-admin-key', 'x-owner-token', 'x-razorpay-signature'],
}

// The admin app is hosted separately (Vercel / local dev) and every /api/admin
// request is authenticated with x-admin-key, so its origin is allowed even if
// ADMIN_ORIGIN was not configured. This fixes preflight "Failed to fetch".
const adminCors = cors({
  ...corsOptions,
  origin: (_origin, callback) => callback(null, true),
})

// Allow local dev frontends to call the deployed API during testing.
const isLocalDevOrigin = (origin) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(String(origin || ''))

const siteCors = cors({
  ...corsOptions,
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin) || isLocalDevOrigin(origin)) {
      return callback(null, true)
    }
    // Decline without throwing, so preflight returns a clean CORS block instead of a 500.
    return callback(null, false)
  },
})

app.use((req, res, next) => {
  if (req.path.startsWith('/api/admin')) return adminCors(req, res, next)
  return siteCors(req, res, next)
})
// Capture raw body for Razorpay webhook signature verification.
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf
    },
  }),
)
app.use(express.urlencoded({ extended: true }))

// Uploaded filenames are unique, so browsers can cache them safely.
app.use('/uploads', express.static(uploadDir, { maxAge: '7d', immutable: true }))

app.get('/', (req, res) => {
  res.json({ success: true, message: 'LittleForever API is running' })
})

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  })
})

app.use('/api/birthday', birthdayRoutes)
app.use('/api/anniversary', anniversaryRoutes)
app.use('/api/apology', apologyRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/admin', adminRoutes)

// Optional: serve the built frontend for a single-service deploy.
if (process.env.SERVE_CLIENT === 'true') {
  const clientDir = path.resolve(__dirname, '..', 'frontend', 'dist')
  app.use(express.static(clientDir))
  app.get(/^\/(?!api\/|uploads\/|assets\/).*/, (req, res, next) => {
    res.sendFile(path.join(clientDir, 'index.html'), (err) => {
      if (err) next(err)
    })
  })
}

app.use(notFound)
app.use(errorHandler)

async function start() {
  try {
    await connectDB()
    try {
      await BirthdayGift.ensureShareSlugIndex()
    } catch (err) {
      console.error('Could not repair shareSlug index:', err.message)
    }
    const server = app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`)
    })

    const shutdown = (signal) => {
      console.log(`${signal} received, closing server...`)
      server.close(() => process.exit(0))
    }

    process.on('SIGTERM', () => shutdown('SIGTERM'))
    process.on('SIGINT', () => shutdown('SIGINT'))
  } catch (err) {
    console.error('Failed to start server:', err.message)
    process.exit(1)
  }
}

start()

export { app }

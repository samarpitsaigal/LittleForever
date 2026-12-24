import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'

import { connectDB } from './config/db.js'
import birthdayRoutes from './routes/birthdayRoutes.js'
import anniversaryRoutes from './routes/anniversaryRoutes.js'
import apologyRoutes from './routes/apologyRoutes.js'
import { notFound, errorHandler } from './middleware/errorHandler.js'
import { uploadDir } from './middleware/upload.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 2000

app.set('trust proxy', 1)

const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error('Origin not allowed by CORS'))
    },
    credentials: true,
  }),
)
app.use(express.json({ limit: '2mb' }))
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

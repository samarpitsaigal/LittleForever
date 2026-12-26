import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const uploadDir = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '..', 'uploads')

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadDir)
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase()
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`
    cb(null, unique)
  },
})

const imageFilter = (req, file, cb) => {
  if (/^image\/(jpe?g|png|webp|gif)$/i.test(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Only image files (jpg, jpeg, png, webp, gif) are allowed'))
  }
}

const audioFilter = (req, file, cb) => {
  if (/^audio\/(webm|mpeg|mp4|ogg|wav|aac|x-m4a|mp3|m4a)$/i.test(file.mimetype) || file.mimetype === 'video/webm') {
    cb(null, true)
  } else {
    cb(new Error('Only audio files (webm, mp3, m4a, wav, ogg) are allowed'))
  }
}

const imageUpload = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
})

const anniversaryImageUpload = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 12 },
})

const apologyImageUpload = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
})

const voiceUpload = multer({
  storage,
  fileFilter: audioFilter,
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
})

const qrUpload = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
})

export const uploadPhotos = imageUpload.array('photos', 5)
export const uploadQrImage = qrUpload.single('qr')
export const uploadAnniversaryPhotos = anniversaryImageUpload.array('photos', 12)
export const uploadApologyPhotos = apologyImageUpload.array('photos', 8)
export const uploadVoiceNote = voiceUpload.single('voice')

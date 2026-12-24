import mongoose from 'mongoose'
import crypto from 'node:crypto'
import { promisify } from 'node:util'

const scryptAsync = promisify(crypto.scrypt)

const photoSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    filename: { type: String, trim: true, default: '' },
  },
  { _id: false }
)

const securitySchema = new mongoose.Schema(
  {
    pinHash: { type: String, required: true, select: false },
    pinSalt: { type: String, required: true, select: false },
    pinLength: { type: Number, enum: [4, 6], default: 4 },
    hint: { type: String, trim: true, maxlength: 60, default: '' },
  },
  { _id: false }
)

const apologyGiftSchema = new mongoose.Schema(
  {
    recipientName: {
      type: String,
      required: [true, 'Recipient name is required'],
      trim: true,
      maxlength: [60, 'Recipient name is too long'],
    },
    senderName: {
      type: String,
      required: [true, 'Your name is required'],
      trim: true,
      maxlength: [60, 'Your name is too long'],
    },
    mood: {
      type: String,
      trim: true,
      maxlength: [60, 'Mood is too long'],
      default: '',
    },
    whatHappened: {
      type: String,
      trim: true,
      maxlength: [160, 'What happened is too long'],
      default: '',
    },
    apologyLetter: {
      type: String,
      required: [true, 'An apology message is required'],
      trim: true,
      maxlength: [2000, 'The apology message cannot be longer than 2000 characters'],
    },
    promises: {
      type: [String],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) &&
          arr.length >= 1 &&
          arr.length <= 5 &&
          arr.every((p) => typeof p === 'string' && p.trim().length > 0 && p.length <= 100),
        message: 'Please add 1 to 5 promises (max 100 characters each)',
      },
      required: [true, 'At least one promise is required'],
    },
    photos: {
      type: [photoSchema],
      validate: {
        validator: (arr) => !arr || arr.length <= 8,
        message: 'You can add at most 8 photos',
      },
      default: [],
    },
    closingLine: {
      type: String,
      trim: true,
      maxlength: [140, 'Closing line is too long'],
      default: '',
    },
    security: {
      type: securitySchema,
      required: true,
    },
    slug: {
      type: String,
      unique: true,
      index: true,
      required: true,
    },
    status: {
      type: String,
      enum: ['draft', 'locked', 'completed'],
      default: 'locked',
    },
    unlockCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
)

apologyGiftSchema.statics.hashPin = async function hashPin(pin) {
  const pinSalt = crypto.randomBytes(16).toString('hex')
  const pinHash = (await scryptAsync(String(pin), pinSalt, 64)).toString('hex')
  return { pinHash, pinSalt }
}

apologyGiftSchema.methods.matchPin = async function matchPin(pin) {
  if (!this.security?.pinHash || !this.security?.pinSalt) return false
  const attempt = await scryptAsync(String(pin), this.security.pinSalt, 64)
  const stored = Buffer.from(this.security.pinHash, 'hex')
  return attempt.length === stored.length && crypto.timingSafeEqual(attempt, stored)
}

apologyGiftSchema.set('toJSON', {
  transform(doc, ret) {
    if (ret.security) {
      delete ret.security.pinHash
      delete ret.security.pinSalt
    }
    delete ret.__v
    return ret
  },
})

const ApologyGift = mongoose.model('ApologyGift', apologyGiftSchema)

export default ApologyGift

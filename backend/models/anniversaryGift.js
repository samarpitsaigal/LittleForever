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

const milestoneSchema = new mongoose.Schema(
  {
    date: { type: String, trim: true, maxlength: 40, default: '' },
    title: { type: String, trim: true, maxlength: 80, default: '' },
    note: { type: String, trim: true, maxlength: 160, default: '' },
  },
  { _id: false }
)

const voiceSchema = new mongoose.Schema(
  {
    url: { type: String, trim: true, default: '' },
    filename: { type: String, trim: true, default: '' },
    mimeType: { type: String, trim: true, default: '' },
    durationSeconds: { type: Number, min: 0, default: 0 },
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

const anniversaryGiftSchema = new mongoose.Schema(
  {
    coupleName: {
      type: String,
      required: [true, 'Your name is required'],
      trim: true,
      maxlength: [60, 'Name is too long'],
    },
    partnerName: {
      type: String,
      required: [true, "Partner's name is required"],
      trim: true,
      maxlength: [60, 'Name is too long'],
    },
    anniversaryDate: {
      type: String,
      trim: true,
      default: '',
    },
    yearsTogether: {
      type: String,
      trim: true,
      maxlength: [20, 'Years value is too long'],
      default: '',
    },
    title: {
      type: String,
      trim: true,
      maxlength: [100, 'Title is too long'],
      default: '',
    },
    nickname: {
      type: String,
      trim: true,
      maxlength: [30, 'Nickname is too long'],
      default: '',
    },
    milestones: {
      type: [milestoneSchema],
      validate: {
        validator: (arr) => !arr || arr.length <= 6,
        message: 'You can add at most 6 milestones',
      },
      default: [],
    },
    memories: {
      type: [photoSchema],
      validate: {
        validator: (arr) => !arr || arr.length <= 12,
        message: 'You can add at most 12 memories',
      },
      default: [],
    },
    beforePhoto: {
      type: photoSchema,
      default: null,
    },
    afterPhoto: {
      type: photoSchema,
      default: null,
    },
    reasons: {
      type: [String],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) &&
          arr.length === 5 &&
          arr.every((r) => typeof r === 'string' && r.trim().length > 0 && r.length <= 70),
        message: 'Please add all 5 reasons (max 70 characters each)',
      },
      required: [true, 'Reasons are required'],
    },
    loveNote: {
      type: String,
      trim: true,
      maxlength: [600, 'Love note cannot be longer than 600 characters'],
      default: '',
    },
    promises: {
      type: [String],
      validate: {
        validator: (arr) =>
          !arr ||
          (arr.length <= 5 &&
            arr.every((p) => typeof p === 'string' && p.trim().length > 0 && p.length <= 80)),
        message: 'Please add up to 5 promises (max 80 characters each)',
      },
      default: [],
    },
    voiceNote: {
      type: voiceSchema,
      default: () => ({ url: '', filename: '', mimeType: '', durationSeconds: 0 }),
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

anniversaryGiftSchema.statics.hashPin = async function hashPin(pin) {
  const pinSalt = crypto.randomBytes(16).toString('hex')
  const pinHash = (await scryptAsync(String(pin), pinSalt, 64)).toString('hex')
  return { pinHash, pinSalt }
}

anniversaryGiftSchema.methods.matchPin = async function matchPin(pin) {
  if (!this.security?.pinHash || !this.security?.pinSalt) return false
  const attempt = await scryptAsync(String(pin), this.security.pinSalt, 64)
  const stored = Buffer.from(this.security.pinHash, 'hex')
  return attempt.length === stored.length && crypto.timingSafeEqual(attempt, stored)
}

anniversaryGiftSchema.set('toJSON', {
  transform(doc, ret) {
    if (ret.security) {
      delete ret.security.pinHash
      delete ret.security.pinSalt
    }
    delete ret.__v
    return ret
  },
})

const AnniversaryGift = mongoose.model('AnniversaryGift', anniversaryGiftSchema)

export default AnniversaryGift

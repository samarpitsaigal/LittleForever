import mongoose from 'mongoose'
import crypto from 'node:crypto'
import { promisify } from 'node:util'

// Async scrypt keeps the event loop free while hashing/unlocking,
// using the same parameters as the previous sync calls so existing gifts still work.
const scryptAsync = promisify(crypto.scrypt)

const cakeSchema = new mongoose.Schema(
  {
    id: { type: String, trim: true, default: '' },
    name: { type: String, trim: true, default: '' },
    emoji: { type: String, trim: true, default: '' },
    note: { type: String, trim: true, default: '' },
  },
  { _id: false }
)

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

const birthdayGiftSchema = new mongoose.Schema(
  {
    // Step 01: The star
    recipientName: {
      type: String,
      required: [true, 'Recipient name is required'],
      trim: true,
      maxlength: [60, 'Recipient name is too long'],
    },
    senderName: {
      type: String,
      required: [true, 'Sender name is required'],
      trim: true,
      maxlength: [60, 'Sender name is too long'],
    },
    turningAge: {
      type: Number,
      min: [1, 'Age must be at least 1'],
      max: [120, 'Age cannot be more than 120'],
      default: null,
    },

    // Step 02: The cake
    cake: {
      type: cakeSchema,
      required: [true, 'A cake must be selected'],
      validate: {
        validator: (value) => Boolean(value && value.name && value.name.trim().length > 0),
        message: 'A cake must be selected',
      },
    },

    // Step 03: Balloons
    balloons: {
      type: [String],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) &&
          arr.length >= 1 &&
          arr.length <= 5 &&
          arr.every((m) => typeof m === 'string' && m.trim().length > 0 && m.length <= 50),
        message: 'Balloons must contain 1 to 5 messages (max 50 characters each)',
      },
      required: [true, 'At least one balloon message is required'],
    },

    // Step 04: Photos (optional, max 5)
    photos: {
      type: [photoSchema],
      validate: {
        validator: (arr) => !arr || arr.length <= 5,
        message: 'You can add at most 5 photos',
      },
      default: [],
    },

    // Step 05: The letter
    letter: {
      type: String,
      required: [true, 'A birthday message is required'],
      trim: true,
      maxlength: [2000, 'The message cannot be longer than 2000 characters'],
    },

    // Step 06: Lock the gift
    security: {
      type: securitySchema,
      required: true,
    },

    // Shareable metadata
    slug: {
      type: String,
      unique: true,
      index: true,
      required: true,
    },
    // Secret capability token for the gift creator (required for payment APIs).
    // Only its SHA-256 hash is stored; raw token is returned once at creation.
    ownerTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    // Public share slug (generated ONLY after verified payment).
    // Partial unique index: only real string slugs are indexed, so multiple
    // unpublished gifts (no shareSlug) never collide.
    shareSlug: {
      type: String,
      index: {
        unique: true,
        partialFilterExpression: { shareSlug: { $type: 'string' } },
      },
      default: undefined,
      trim: true,
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    paymentOrderId: {
      type: String,
      default: '',
      index: true,
    },
    paymentId: {
      type: String,
      default: '',
    },
    paidAmount: {
      type: Number,
      default: null, // paise; snapshot of amount actually paid for this gift
      min: 0,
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

birthdayGiftSchema.statics.hashPin = async function hashPin(pin) {
  const pinSalt = crypto.randomBytes(16).toString('hex')
  const pinHash = (await scryptAsync(String(pin), pinSalt, 64)).toString('hex')
  return { pinHash, pinSalt }
}

birthdayGiftSchema.methods.matchPin = async function matchPin(pin) {
  if (!this.security?.pinHash || !this.security?.pinSalt) {
    return false
  }

  const attempt = await scryptAsync(String(pin), this.security.pinSalt, 64)
  const stored = Buffer.from(this.security.pinHash, 'hex')

  return attempt.length === stored.length && crypto.timingSafeEqual(attempt, stored)
}

birthdayGiftSchema.statics.generateOwnerToken = function generateOwnerToken() {
  return crypto.randomBytes(24).toString('base64url')
}

birthdayGiftSchema.statics.hashOwnerToken = function hashOwnerToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex')
}

// Repairs databases created with the old unique+sparse index that stored
// `shareSlug: null` on every unpublished gift and rejected all later gifts.
birthdayGiftSchema.statics.ensureShareSlugIndex = async function ensureShareSlugIndex() {
  const coll = this.collection
  await coll.updateMany({ shareSlug: null }, { $unset: { shareSlug: '' } })

  const indexes = await coll.indexes()
  const legacy = indexes.find(
    (idx) =>
      idx.name === 'shareSlug_1' &&
      idx.unique &&
      (idx.sparse || !idx.partialFilterExpression)
  )
  if (legacy) {
    await coll.dropIndex('shareSlug_1')
  }

  await coll.createIndex(
    { shareSlug: 1 },
    {
      name: 'shareSlug_1',
      unique: true,
      partialFilterExpression: { shareSlug: { $type: 'string' } },
    }
  )
}

birthdayGiftSchema.methods.matchOwnerToken = function matchOwnerToken(token) {
  const stored = this.get('ownerTokenHash') || this.ownerTokenHash
  if (!stored || !token) return false
  const attempt = birthdayGiftSchema.statics.hashOwnerToken(token)
  const a = Buffer.from(stored, 'hex')
  const b = Buffer.from(attempt, 'hex')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

birthdayGiftSchema.set('toJSON', {
  transform(doc, ret) {
    if (ret.security) {
      delete ret.security.pinHash
      delete ret.security.pinSalt
    }
    delete ret.ownerTokenHash
    delete ret.__v
    return ret
  },
})

const BirthdayGift = mongoose.model('BirthdayGift', birthdayGiftSchema)

export default BirthdayGift

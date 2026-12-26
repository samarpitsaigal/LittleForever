import BirthdayGift from '../models/birthdayGift.js'
import { generateSlug } from '../utils/slug.js'

export async function createGift(req, res) {
  const {
    recipientName,
    senderName,
    turningAge,
    cake,
    balloons,
    photos,
    letter,
    pin,
    pinLength,
    pinHint,
  } = req.body

  const { pinHash, pinSalt } = await BirthdayGift.hashPin(pin)
  const ownerToken = BirthdayGift.generateOwnerToken()
  const ownerTokenHash = BirthdayGift.hashOwnerToken(ownerToken)

  let gift = null
  let lastError = null

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      gift = await BirthdayGift.create({
        recipientName,
        senderName,
        turningAge,
        cake,
        balloons,
        photos,
        letter,
        security: { pinHash, pinSalt, pinLength, hint: pinHint },
        ownerTokenHash,
        slug: generateSlug(recipientName),
        status: 'locked',
      })
      break
    } catch (err) {
      if (err.code === 11000) {
        lastError = err
        continue
      }
      throw err
    }
  }

  if (!gift) {
    throw lastError || new Error('Could not create the gift, please try again')
  }

  res.status(201).json({ success: true, data: { ...gift.toJSON(), ownerToken } })
}

export async function uploadGiftPhotos(req, res) {
  const files = req.files || []

  if (!files.length) {
    return res.status(400).json({ success: false, message: 'No photos were uploaded' })
  }

  const data = files.map((file) => ({
    url: `/uploads/${file.filename}`,
    filename: file.filename,
  }))

  res.status(201).json({ success: true, data })
}

export async function getAllGifts(req, res) {
  const gifts = await BirthdayGift.find().sort({ createdAt: -1 })
  res.json({ success: true, count: gifts.length, data: gifts })
}

export async function getGiftById(req, res) {
  const gift = await BirthdayGift.findById(req.params.id)

  if (!gift) {
    return res.status(404).json({ success: false, message: 'Gift not found' })
  }

  res.json({ success: true, data: gift.toJSON() })
}

function toPublicGiftInfo(gift) {
  return {
    id: String(gift._id || ''),
    shareSlug: gift.shareSlug || '',
    recipientName: gift.recipientName,
    pinLength: gift.security?.pinLength ?? 4,
    hint: gift.security?.hint ?? '',
    status: gift.status,
    isPublished: Boolean(gift.isPublished),
    createdAt: gift.createdAt,
  }
}

export async function getGiftBySlug(req, res) {
  const gift = await BirthdayGift.findOne({ slug: req.params.slug })
    .select('_id slug shareSlug recipientName security.pinLength security.hint status isPublished createdAt')
    .lean()

  if (!gift) {
    return res.status(404).json({ success: false, message: 'Gift not found' })
  }

  res.json({ success: true, data: toPublicGiftInfo(gift) })
}

export async function getGiftByShareSlug(req, res) {
  const gift = await BirthdayGift.findOne({ shareSlug: req.params.shareSlug, isPublished: true })
    .select('_id slug shareSlug recipientName security.pinLength security.hint status isPublished createdAt')
    .lean()

  if (!gift) {
    return res.status(404).json({ success: false, message: 'Gift not found' })
  }

  res.json({ success: true, data: toPublicGiftInfo(gift) })
}

async function unlockGiftRecord(gift, pin) {
  if (pin === undefined || pin === null || String(pin).trim() === '') {
    const err = new Error('Please enter the secret pass')
    err.status = 400
    throw err
  }
  if (!gift) {
    const err = new Error('Gift not found')
    err.status = 404
    throw err
  }
  if (!(await gift.matchPin(String(pin)))) {
    const err = new Error('Incorrect pass. Please try again.')
    err.status = 401
    throw err
  }

  await BirthdayGift.updateOne(
    { _id: gift._id },
    { $inc: { unlockCount: 1 }, $set: { status: 'completed' } }
  )

  const fresh = await BirthdayGift.findById(gift._id)
  return fresh
}

export async function unlockGift(req, res) {
  const gift = await BirthdayGift.findOne({ slug: req.params.slug }).select(
    '+security.pinHash +security.pinSalt'
  )
  try {
    const unlocked = await unlockGiftRecord(gift, req.body?.pin)
    res.json({ success: true, data: unlocked.toJSON() })
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message || 'Unable to unlock gift' })
  }
}

export async function unlockGiftByShareSlug(req, res) {
  const gift = await BirthdayGift.findOne({ shareSlug: req.params.shareSlug, isPublished: true }).select(
    '+security.pinHash +security.pinSalt'
  )
  try {
    const unlocked = await unlockGiftRecord(gift, req.body?.pin)
    res.json({ success: true, data: unlocked.toJSON() })
  } catch (err) {
    return res.status(err.status || 500).json({ success: false, message: err.message || 'Unable to unlock gift' })
  }
}

export async function updateGift(req, res) {
  const { updates = {}, pinData = null } = req.body

  const gift = await BirthdayGift.findById(req.params.id)

  if (!gift) {
    return res.status(404).json({ success: false, message: 'Gift not found' })
  }

  const { pinHint, ...rest } = updates
  Object.assign(gift, rest)

  if (pinHint !== undefined) {
    gift.security.hint = pinHint
  }

  if (pinData) {
    const { pinHash, pinSalt } = await BirthdayGift.hashPin(pinData.pin)
    gift.security.pinHash = pinHash
    gift.security.pinSalt = pinSalt
    gift.security.pinLength = pinData.pinLength
  }

  await gift.save()

  res.json({ success: true, data: gift.toJSON() })
}

export async function deleteGift(req, res) {
  const gift = await BirthdayGift.findByIdAndDelete(req.params.id)

  if (!gift) {
    return res.status(404).json({ success: false, message: 'Gift not found' })
  }

  res.json({ success: true, message: 'Gift deleted' })
}

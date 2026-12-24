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

  res.status(201).json({ success: true, data: gift.toJSON() })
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

export async function getGiftBySlug(req, res) {
  const gift = await BirthdayGift.findOne({ slug: req.params.slug })
    .select('slug recipientName security.pinLength security.hint status createdAt')
    .lean()

  if (!gift) {
    return res.status(404).json({ success: false, message: 'Gift not found' })
  }

  res.json({
    success: true,
    data: {
      slug: gift.slug,
      recipientName: gift.recipientName,
      pinLength: gift.security?.pinLength ?? 4,
      hint: gift.security?.hint ?? '',
      status: gift.status,
      createdAt: gift.createdAt,
    },
  })
}

export async function unlockGift(req, res) {
  const { pin } = req.body || {}

  if (pin === undefined || pin === null || String(pin).trim() === '') {
    return res.status(400).json({ success: false, message: 'Please enter the secret pass' })
  }

  const gift = await BirthdayGift.findOne({ slug: req.params.slug }).select(
    '+security.pinHash +security.pinSalt'
  )

  if (!gift) {
    return res.status(404).json({ success: false, message: 'Gift not found' })
  }

  if (!(await gift.matchPin(String(pin)))) {
    return res.status(401).json({ success: false, message: 'Incorrect pass. Please try again.' })
  }

  gift.unlockCount += 1
  gift.status = 'completed'
  await BirthdayGift.updateOne(
    { _id: gift._id },
    { $inc: { unlockCount: 1 }, $set: { status: 'completed' } }
  )

  res.json({ success: true, data: gift.toJSON() })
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

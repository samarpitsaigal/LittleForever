import ApologyGift from '../models/apologyGift.js'
import { generateSlug } from '../utils/slug.js'

export async function createApology(req, res) {
  const {
    recipientName,
    senderName,
    mood,
    whatHappened,
    apologyLetter,
    promises,
    photos,
    closingLine,
    pin,
    pinLength,
    pinHint,
  } = req.body

  const { pinHash, pinSalt } = await ApologyGift.hashPin(pin)

  let gift = null
  let lastError = null

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      gift = await ApologyGift.create({
        recipientName,
        senderName,
        mood,
        whatHappened,
        apologyLetter,
        promises,
        photos,
        closingLine,
        security: { pinHash, pinSalt, pinLength, hint: pinHint },
        slug: generateSlug(recipientName || 'apology'),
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
    throw lastError || new Error('Could not create the apology gift, please try again')
  }

  res.status(201).json({ success: true, data: gift.toJSON() })
}

export async function uploadApologyPhotos(req, res) {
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

export async function getAllApologies(req, res) {
  const gifts = await ApologyGift.find().sort({ createdAt: -1 })
  res.json({ success: true, count: gifts.length, data: gifts })
}

export async function getApologyById(req, res) {
  const gift = await ApologyGift.findById(req.params.id)
  if (!gift) {
    return res.status(404).json({ success: false, message: 'Apology gift not found' })
  }
  res.json({ success: true, data: gift.toJSON() })
}

export async function getApologyBySlug(req, res) {
  const gift = await ApologyGift.findOne({ slug: req.params.slug })
    .select('slug recipientName senderName security.pinLength security.hint status createdAt')
    .lean()
  if (!gift) {
    return res.status(404).json({ success: false, message: 'Apology gift not found' })
  }
  res.json({
    success: true,
    data: {
      slug: gift.slug,
      recipientName: gift.recipientName,
      senderName: gift.senderName,
      pinLength: gift.security?.pinLength ?? 4,
      hint: gift.security?.hint ?? '',
      status: gift.status,
      createdAt: gift.createdAt,
    },
  })
}

export async function unlockApology(req, res) {
  const { pin } = req.body || {}
  if (pin === undefined || pin === null || String(pin).trim() === '') {
    return res.status(400).json({ success: false, message: 'Please enter the secret pass' })
  }

  const gift = await ApologyGift.findOne({ slug: req.params.slug }).select(
    '+security.pinHash +security.pinSalt'
  )
  if (!gift) {
    return res.status(404).json({ success: false, message: 'Apology gift not found' })
  }
  if (!(await gift.matchPin(String(pin)))) {
    return res.status(401).json({ success: false, message: 'Incorrect pass. Please try again.' })
  }

  gift.unlockCount += 1
  gift.status = 'completed'
  await ApologyGift.updateOne(
    { _id: gift._id },
    { $inc: { unlockCount: 1 }, $set: { status: 'completed' } }
  )

  res.json({ success: true, data: gift.toJSON() })
}

export async function updateApology(req, res) {
  const { updates = {}, pinData = null } = req.body
  const gift = await ApologyGift.findById(req.params.id)
  if (!gift) {
    return res.status(404).json({ success: false, message: 'Apology gift not found' })
  }

  const { pinHint, ...rest } = updates
  Object.assign(gift, rest)

  if (pinHint !== undefined) {
    gift.security.hint = pinHint
  }

  if (pinData) {
    const { pinHash, pinSalt } = await ApologyGift.hashPin(pinData.pin)
    gift.security.pinHash = pinHash
    gift.security.pinSalt = pinSalt
    gift.security.pinLength = pinData.pinLength
  }

  await gift.save()
  res.json({ success: true, data: gift.toJSON() })
}

export async function deleteApology(req, res) {
  const gift = await ApologyGift.findByIdAndDelete(req.params.id)
  if (!gift) {
    return res.status(404).json({ success: false, message: 'Apology gift not found' })
  }
  res.json({ success: true, message: 'Apology gift deleted' })
}

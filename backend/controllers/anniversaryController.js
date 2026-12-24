import AnniversaryGift from '../models/anniversaryGift.js'
import { generateSlug } from '../utils/slug.js'

export async function createAnniversary(req, res) {
  const {
    coupleName,
    partnerName,
    anniversaryDate,
    yearsTogether,
    title,
    nickname,
    milestones,
    promises,
    memories,
    beforePhoto,
    afterPhoto,
    reasons,
    loveNote,
    voiceNote,
    pin,
    pinLength,
    pinHint,
  } = req.body

  const { pinHash, pinSalt } = await AnniversaryGift.hashPin(pin)

  let gift = null
  let lastError = null

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      gift = await AnniversaryGift.create({
        coupleName,
        partnerName,
        anniversaryDate,
        yearsTogether,
        title,
        nickname,
        milestones,
        promises,
        memories,
        beforePhoto,
        afterPhoto,
        reasons,
        loveNote,
        voiceNote,
        security: { pinHash, pinSalt, pinLength, hint: pinHint },
        slug: generateSlug(coupleName || 'anniversary'),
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
    throw lastError || new Error('Could not create the anniversary gift, please try again')
  }

  res.status(201).json({ success: true, data: gift.toJSON() })
}

export async function uploadAnniversaryPhotos(req, res) {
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

export async function uploadAnniversaryVoice(req, res) {
  const file = req.file
  if (!file) {
    return res.status(400).json({ success: false, message: 'No voice note was uploaded' })
  }
  res.status(201).json({
    success: true,
    data: {
      url: `/uploads/${file.filename}`,
      filename: file.filename,
      mimeType: file.mimetype || '',
    },
  })
}

export async function getAllAnniversaries(req, res) {
  const gifts = await AnniversaryGift.find().sort({ createdAt: -1 })
  res.json({ success: true, count: gifts.length, data: gifts })
}

export async function getAnniversaryById(req, res) {
  const gift = await AnniversaryGift.findById(req.params.id)
  if (!gift) {
    return res.status(404).json({ success: false, message: 'Anniversary gift not found' })
  }
  res.json({ success: true, data: gift.toJSON() })
}

export async function getAnniversaryBySlug(req, res) {
  const gift = await AnniversaryGift.findOne({ slug: req.params.slug })
    .select('slug coupleName partnerName security.pinLength security.hint status createdAt')
    .lean()
  if (!gift) {
    return res.status(404).json({ success: false, message: 'Anniversary gift not found' })
  }
  res.json({
    success: true,
    data: {
      slug: gift.slug,
      coupleName: gift.coupleName,
      partnerName: gift.partnerName,
      pinLength: gift.security?.pinLength ?? 4,
      hint: gift.security?.hint ?? '',
      status: gift.status,
      createdAt: gift.createdAt,
    },
  })
}

export async function unlockAnniversary(req, res) {
  const { pin } = req.body || {}
  if (pin === undefined || pin === null || String(pin).trim() === '') {
    return res.status(400).json({ success: false, message: 'Please enter the secret pass' })
  }

  const gift = await AnniversaryGift.findOne({ slug: req.params.slug }).select(
    '+security.pinHash +security.pinSalt'
  )
  if (!gift) {
    return res.status(404).json({ success: false, message: 'Anniversary gift not found' })
  }
  if (!(await gift.matchPin(String(pin)))) {
    return res.status(401).json({ success: false, message: 'Incorrect pass. Please try again.' })
  }

  gift.unlockCount += 1
  gift.status = 'completed'
  await AnniversaryGift.updateOne(
    { _id: gift._id },
    { $inc: { unlockCount: 1 }, $set: { status: 'completed' } }
  )

  res.json({ success: true, data: gift.toJSON() })
}

export async function updateAnniversary(req, res) {
  const { updates = {}, pinData = null } = req.body
  const gift = await AnniversaryGift.findById(req.params.id)
  if (!gift) {
    return res.status(404).json({ success: false, message: 'Anniversary gift not found' })
  }

  const { pinHint, ...rest } = updates
  Object.assign(gift, rest)

  if (pinHint !== undefined) {
    gift.security.hint = pinHint
  }

  if (pinData) {
    const { pinHash, pinSalt } = await AnniversaryGift.hashPin(pinData.pin)
    gift.security.pinHash = pinHash
    gift.security.pinSalt = pinSalt
    gift.security.pinLength = pinData.pinLength
  }

  await gift.save()
  res.json({ success: true, data: gift.toJSON() })
}

export async function deleteAnniversary(req, res) {
  const gift = await AnniversaryGift.findByIdAndDelete(req.params.id)
  if (!gift) {
    return res.status(404).json({ success: false, message: 'Anniversary gift not found' })
  }
  res.json({ success: true, message: 'Anniversary gift deleted' })
}

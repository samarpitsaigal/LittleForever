const MAX_PHOTOS = 8
const MAX_PROMISES = 5
const MAX_PROMISE_LEN = 100
const MAX_LETTER_LEN = 2000
const MAX_WHAT_LEN = 160
const MAX_CLOSING_LEN = 140

const trimString = (value) => (typeof value === 'string' ? value.trim() : '')

function normalizePhotos(photos, errors) {
  if (photos === undefined || photos === null) return []
  if (!Array.isArray(photos)) {
    errors.push('Photos must be a list')
    return null
  }
  if (photos.length > MAX_PHOTOS) {
    errors.push(`You can add at most ${MAX_PHOTOS} photos`)
    return null
  }
  const cleaned = []
  for (const photo of photos) {
    const url = trimString(photo?.url)
    if (!url) {
      errors.push('Each photo needs a valid URL')
      return null
    }
    cleaned.push({ url, filename: trimString(photo?.filename) })
  }
  return cleaned
}

function normalizePromises(promises, errors) {
  if (!Array.isArray(promises)) {
    errors.push('Promises must be a list')
    return null
  }
  const cleaned = promises.map((p) => trimString(p)).filter((p) => p.length > 0)
  if (cleaned.length === 0) {
    errors.push('Add at least one promise')
    return null
  }
  if (cleaned.length > MAX_PROMISES) {
    errors.push(`You can add at most ${MAX_PROMISES} promises`)
    return null
  }
  if (cleaned.some((p) => p.length > MAX_PROMISE_LEN)) {
    errors.push(`Each promise must be ${MAX_PROMISE_LEN} characters or less`)
    return null
  }
  return cleaned
}

function normalizePin(pin, pinLength, errors) {
  const raw = pin === undefined || pin === null ? '' : String(pin)
  const length = Number(pinLength)

  if (![4, 6].includes(length)) {
    errors.push('Pass length must be 4 or 6 digits')
    return null
  }
  if (!/^\d+$/.test(raw)) {
    errors.push('The secret pass must contain only digits')
    return null
  }
  if (raw.length !== length) {
    errors.push(`The secret pass must be exactly ${length} digits`)
    return null
  }
  return { pin: raw, pinLength: length }
}

export function validateCreateApology(req, res, next) {
  const errors = []
  const body = req.body || {}

  const recipientName = trimString(body.recipientName)
  const senderName = trimString(body.senderName)
  const mood = trimString(body.mood)
  const whatHappened = trimString(body.whatHappened)
  const apologyLetter = trimString(body.apologyLetter)
  const closingLine = trimString(body.closingLine)

  if (!recipientName) errors.push('Recipient name is required')
  else if (recipientName.length > 60) errors.push('Recipient name is too long')

  if (!senderName) errors.push('Your name is required')
  else if (senderName.length > 60) errors.push('Your name is too long')

  if (mood.length > 60) errors.push('Mood is too long')
  if (whatHappened.length > MAX_WHAT_LEN) errors.push(`"What happened" must be ${MAX_WHAT_LEN} characters or less`)
  if (!apologyLetter) errors.push('An apology message is required')
  else if (apologyLetter.length > MAX_LETTER_LEN) errors.push(`Apology message cannot be longer than ${MAX_LETTER_LEN} characters`)
  if (closingLine.length > MAX_CLOSING_LEN) errors.push(`Closing line must be ${MAX_CLOSING_LEN} characters or less`)

  const promises = normalizePromises(body.promises, errors)
  const photos = normalizePhotos(body.photos, errors)
  const pinData = normalizePin(body.pin, body.pinLength ?? 4, errors)
  const pinHint = trimString(body.pinHint)
  if (pinHint.length > 60) errors.push('Hint cannot be longer than 60 characters')

  if (errors.length) {
    return res.status(400).json({ success: false, message: errors[0], errors })
  }

  req.body = {
    recipientName,
    senderName,
    mood,
    whatHappened,
    apologyLetter,
    promises,
    photos,
    closingLine,
    pin: pinData.pin,
    pinLength: pinData.pinLength,
    pinHint,
  }

  next()
}

export function validateUpdateApology(req, res, next) {
  const errors = []
  const body = req.body || {}
  const updates = {}

  if (body.recipientName !== undefined) {
    const v = trimString(body.recipientName)
    if (!v) errors.push('Recipient name cannot be empty')
    else if (v.length > 60) errors.push('Recipient name is too long')
    else updates.recipientName = v
  }
  if (body.senderName !== undefined) {
    const v = trimString(body.senderName)
    if (!v) errors.push('Your name cannot be empty')
    else if (v.length > 60) errors.push('Your name is too long')
    else updates.senderName = v
  }
  if (body.mood !== undefined) {
    const v = trimString(body.mood)
    if (v.length > 60) errors.push('Mood is too long')
    else updates.mood = v
  }
  if (body.whatHappened !== undefined) {
    const v = trimString(body.whatHappened)
    if (v.length > MAX_WHAT_LEN) errors.push(`"What happened" must be ${MAX_WHAT_LEN} characters or less`)
    else updates.whatHappened = v
  }
  if (body.apologyLetter !== undefined) {
    const v = trimString(body.apologyLetter)
    if (!v) errors.push('Apology message cannot be empty')
    else if (v.length > MAX_LETTER_LEN) errors.push(`Apology message cannot be longer than ${MAX_LETTER_LEN} characters`)
    else updates.apologyLetter = v
  }
  if (body.closingLine !== undefined) {
    const v = trimString(body.closingLine)
    if (v.length > MAX_CLOSING_LEN) errors.push(`Closing line must be ${MAX_CLOSING_LEN} characters or less`)
    else updates.closingLine = v
  }
  if (body.promises !== undefined) {
    const v = normalizePromises(body.promises, errors)
    if (v) updates.promises = v
  }
  if (body.photos !== undefined) {
    const v = normalizePhotos(body.photos, errors)
    if (v) updates.photos = v
  }

  let pinData = null
  if (body.pin !== undefined) {
    pinData = normalizePin(body.pin, body.pinLength ?? 4, errors)
  }
  if (body.pinHint !== undefined) {
    const hint = trimString(body.pinHint)
    if (hint.length > 60) errors.push('Hint cannot be longer than 60 characters')
    else updates.pinHint = hint
  }

  if (errors.length) {
    return res.status(400).json({ success: false, message: errors[0], errors })
  }

  req.body = { updates, pinData }
  next()
}

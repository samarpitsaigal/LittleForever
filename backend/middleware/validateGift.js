const MAX_PHOTOS = 5
const MAX_BALLOONS = 5
const MAX_BALLOON_LEN = 50
const MAX_LETTER_LEN = 2000

const trimString = (value) => (typeof value === 'string' ? value.trim() : '')

function normalizeCake(cake, errors) {
  if (!cake || typeof cake !== 'object') {
    errors.push('A cake must be selected')
    return null
  }

  const name = trimString(cake.name)
  if (!name) {
    errors.push('A cake must be selected')
    return null
  }

  return {
    id: trimString(cake.id),
    name,
    emoji: trimString(cake.emoji),
    note: trimString(cake.note),
  }
}

function normalizeBalloons(balloons, errors) {
  if (!Array.isArray(balloons)) {
    errors.push('Balloon messages must be a list')
    return null
  }

  const cleaned = balloons.map((m) => trimString(m)).filter((m) => m.length > 0)

  if (cleaned.length === 0) {
    errors.push('Write at least one balloon message')
    return null
  }
  if (cleaned.length > MAX_BALLOONS) {
    errors.push(`You can add at most ${MAX_BALLOONS} balloon messages`)
    return null
  }
  if (cleaned.some((m) => m.length > MAX_BALLOON_LEN)) {
    errors.push(`Each balloon message must be ${MAX_BALLOON_LEN} characters or less`)
    return null
  }

  return cleaned
}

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

export function validateCreateGift(req, res, next) {
  const errors = []
  const body = req.body || {}

  const recipientName = trimString(body.recipientName)
  const senderName = trimString(body.senderName)
  const letter = trimString(body.letter)

  if (!recipientName) errors.push('Recipient name is required')
  else if (recipientName.length > 60) errors.push('Recipient name is too long')

  if (!senderName) errors.push('Your name is required')
  else if (senderName.length > 60) errors.push('Your name is too long')

  let turningAge = null
  if (body.turningAge !== undefined && body.turningAge !== null && body.turningAge !== '') {
    turningAge = Number(body.turningAge)
    if (!Number.isInteger(turningAge) || turningAge < 1 || turningAge > 120) {
      errors.push('Turning age must be a whole number between 1 and 120')
    }
  }

  const cake = normalizeCake(body.cake, errors)
  const balloons = normalizeBalloons(body.balloons, errors)
  const photos = normalizePhotos(body.photos, errors)

  if (!letter) errors.push('A birthday message is required')
  else if (letter.length > MAX_LETTER_LEN) {
    errors.push(`The message cannot be longer than ${MAX_LETTER_LEN} characters`)
  }

  const pinData = normalizePin(body.pin, body.pinLength ?? 4, errors)
  const pinHint = trimString(body.pinHint)
  if (pinHint.length > 60) errors.push('Hint cannot be longer than 60 characters')

  if (errors.length) {
    return res.status(400).json({ success: false, message: errors[0], errors })
  }

  req.body = {
    recipientName,
    senderName,
    turningAge,
    cake,
    balloons,
    photos,
    letter,
    pin: pinData.pin,
    pinLength: pinData.pinLength,
    pinHint,
  }

  next()
}

export function validateUpdateGift(req, res, next) {
  const errors = []
  const body = req.body || {}
  const updates = {}

  if (body.recipientName !== undefined) {
    const value = trimString(body.recipientName)
    if (!value) errors.push('Recipient name cannot be empty')
    else if (value.length > 60) errors.push('Recipient name is too long')
    else updates.recipientName = value
  }

  if (body.senderName !== undefined) {
    const value = trimString(body.senderName)
    if (!value) errors.push('Your name cannot be empty')
    else if (value.length > 60) errors.push('Your name is too long')
    else updates.senderName = value
  }

  if (body.turningAge !== undefined) {
    if (body.turningAge === null || body.turningAge === '') {
      updates.turningAge = null
    } else {
      const value = Number(body.turningAge)
      if (!Number.isInteger(value) || value < 1 || value > 120) {
        errors.push('Turning age must be a whole number between 1 and 120')
      } else {
        updates.turningAge = value
      }
    }
  }

  if (body.cake !== undefined) {
    const cake = normalizeCake(body.cake, errors)
    if (cake) updates.cake = cake
  }

  if (body.balloons !== undefined) {
    const balloons = normalizeBalloons(body.balloons, errors)
    if (balloons) updates.balloons = balloons
  }

  if (body.photos !== undefined) {
    const photos = normalizePhotos(body.photos, errors)
    if (photos) updates.photos = photos
  }

  if (body.letter !== undefined) {
    const letter = trimString(body.letter)
    if (!letter) errors.push('A birthday message cannot be empty')
    else if (letter.length > MAX_LETTER_LEN) {
      errors.push(`The message cannot be longer than ${MAX_LETTER_LEN} characters`)
    } else {
      updates.letter = letter
    }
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

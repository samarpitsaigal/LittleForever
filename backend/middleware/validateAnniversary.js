const MAX_MEMORIES = 12
const MAX_REASONS = 5
const MAX_REASON_LEN = 70
const MAX_NOTE_LEN = 600
const MAX_MILESTONES = 6
const MAX_MILESTONE_TITLE_LEN = 80
const MAX_MILESTONE_DATE_LEN = 40
const MAX_MILESTONE_NOTE_LEN = 160
const MAX_PROMISES = 5
const MAX_PROMISE_LEN = 80
const MAX_NICKNAME_LEN = 30

const trimString = (value) => (typeof value === 'string' ? value.trim() : '')

function normalizePhoto(photo, errors, label = 'Photo') {
  if (photo === undefined || photo === null || photo === '') return null
  if (typeof photo !== 'object') {
    errors.push(`${label} is invalid`)
    return null
  }
  const url = trimString(photo.url)
  if (!url) {
    errors.push(`${label} URL is missing`)
    return null
  }
  return { url, filename: trimString(photo.filename) }
}

function normalizeMemories(memories, errors) {
  if (memories === undefined || memories === null) return []
  if (!Array.isArray(memories)) {
    errors.push('Memories must be a list')
    return null
  }
  if (memories.length > MAX_MEMORIES) {
    errors.push(`You can add at most ${MAX_MEMORIES} memories`)
    return null
  }
  const cleaned = []
  for (const photo of memories) {
    const normalized = normalizePhoto(photo, errors, 'Memory photo')
    if (!normalized) return null
    cleaned.push(normalized)
  }
  return cleaned
}

function normalizeMilestones(milestones, errors) {
  if (milestones === undefined || milestones === null) return []
  if (!Array.isArray(milestones)) {
    errors.push('Milestones must be a list')
    return null
  }
  if (milestones.length > MAX_MILESTONES) {
    errors.push(`You can add at most ${MAX_MILESTONES} milestones`)
    return null
  }
  const cleaned = []
  for (const item of milestones) {
    if (item === undefined || item === null) continue
    if (typeof item !== 'object') {
      errors.push('A milestone is invalid')
      return null
    }
    const date = trimString(item.date)
    const title = trimString(item.title)
    const note = trimString(item.note)
    if (!date && !title && !note) continue
    if (!title) {
      errors.push('Every milestone needs a moment')
      return null
    }
    if (title.length > MAX_MILESTONE_TITLE_LEN) {
      errors.push(`A milestone moment must be ${MAX_MILESTONE_TITLE_LEN} characters or less`)
      return null
    }
    if (date.length > MAX_MILESTONE_DATE_LEN) {
      errors.push(`A milestone date must be ${MAX_MILESTONE_DATE_LEN} characters or less`)
      return null
    }
    if (note.length > MAX_MILESTONE_NOTE_LEN) {
      errors.push(`A milestone memory must be ${MAX_MILESTONE_NOTE_LEN} characters or less`)
      return null
    }
    cleaned.push({ date, title, note })
  }
  return cleaned
}

function normalizePromises(promises, errors) {
  if (promises === undefined || promises === null) return []
  if (!Array.isArray(promises)) {
    errors.push('Promises must be a list')
    return null
  }
  const cleaned = promises.map((p) => trimString(p)).filter(Boolean)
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

function normalizeReasons(reasons, errors) {
  if (!Array.isArray(reasons)) {
    errors.push('Reasons must be a list')
    return null
  }
  if (reasons.length !== MAX_REASONS) {
    errors.push(`Please provide exactly ${MAX_REASONS} reasons`)
    return null
  }
  const cleaned = reasons.map((r) => trimString(r))
  if (cleaned.some((r) => r.length === 0)) {
    errors.push('Please fill in all 5 reasons')
    return null
  }
  if (cleaned.some((r) => r.length > MAX_REASON_LEN)) {
    errors.push(`Each reason must be ${MAX_REASON_LEN} characters or less`)
    return null
  }
  return cleaned
}

function normalizeVoiceNote(voiceNote, errors) {
  if (!voiceNote || typeof voiceNote !== 'object') {
    return { url: '', filename: '', mimeType: '', durationSeconds: 0 }
  }
  const url = trimString(voiceNote.url)
  if (!url) {
    return { url: '', filename: '', mimeType: '', durationSeconds: 0 }
  }
  const durationSeconds = Number(voiceNote.durationSeconds ?? 0)
  if (!Number.isFinite(durationSeconds) || durationSeconds < 0 || durationSeconds > 600) {
    errors.push('Voice note duration is invalid')
    return null
  }
  return {
    url,
    filename: trimString(voiceNote.filename),
    mimeType: trimString(voiceNote.mimeType),
    durationSeconds: Math.round(durationSeconds),
  }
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

export function validateCreateAnniversary(req, res, next) {
  const errors = []
  const body = req.body || {}

  const coupleName = trimString(body.coupleName)
  const partnerName = trimString(body.partnerName)
  const anniversaryDate = trimString(body.anniversaryDate)
  const yearsTogether = trimString(body.yearsTogether)
  const title = trimString(body.title)
  const nickname = trimString(body.nickname)
  const loveNote = trimString(body.loveNote)

  if (!coupleName) errors.push('Your name is required')
  else if (coupleName.length > 60) errors.push('Your name is too long')

  if (!partnerName) errors.push("Partner's name is required")
  else if (partnerName.length > 60) errors.push("Partner's name is too long")

  if (yearsTogether.length > 20) errors.push('Years value is too long')
  if (title.length > 100) errors.push('Title is too long')
  if (nickname.length > MAX_NICKNAME_LEN) errors.push(`Nickname cannot be longer than ${MAX_NICKNAME_LEN} characters`)
  if (loveNote.length > MAX_NOTE_LEN) errors.push(`Love note cannot be longer than ${MAX_NOTE_LEN} characters`)

  const milestones = normalizeMilestones(body.milestones, errors)
  const promises = normalizePromises(body.promises, errors)
  const memories = normalizeMemories(body.memories, errors)
  const beforePhoto = normalizePhoto(body.beforePhoto, errors, 'Before photo')
  const afterPhoto = normalizePhoto(body.afterPhoto, errors, 'After photo')
  const reasons = normalizeReasons(body.reasons, errors)
  const voiceNote = normalizeVoiceNote(body.voiceNote, errors)

  const pinData = normalizePin(body.pin, body.pinLength ?? 4, errors)
  const pinHint = trimString(body.pinHint)
  if (pinHint.length > 60) errors.push('Hint cannot be longer than 60 characters')

  if (errors.length) {
    return res.status(400).json({ success: false, message: errors[0], errors })
  }

  req.body = {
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
    pin: pinData.pin,
    pinLength: pinData.pinLength,
    pinHint,
  }

  next()
}

export function validateUpdateAnniversary(req, res, next) {
  const errors = []
  const body = req.body || {}
  const updates = {}

  if (body.coupleName !== undefined) {
    const v = trimString(body.coupleName)
    if (!v) errors.push('Your name cannot be empty')
    else if (v.length > 60) errors.push('Your name is too long')
    else updates.coupleName = v
  }
  if (body.partnerName !== undefined) {
    const v = trimString(body.partnerName)
    if (!v) errors.push("Partner's name cannot be empty")
    else if (v.length > 60) errors.push("Partner's name is too long")
    else updates.partnerName = v
  }
  if (body.anniversaryDate !== undefined) updates.anniversaryDate = trimString(body.anniversaryDate)
  if (body.yearsTogether !== undefined) {
    const v = trimString(body.yearsTogether)
    if (v.length > 20) errors.push('Years value is too long')
    else updates.yearsTogether = v
  }
  if (body.title !== undefined) {
    const v = trimString(body.title)
    if (v.length > 100) errors.push('Title is too long')
    else updates.title = v
  }
  if (body.nickname !== undefined) {
    const v = trimString(body.nickname)
    if (v.length > MAX_NICKNAME_LEN) errors.push(`Nickname cannot be longer than ${MAX_NICKNAME_LEN} characters`)
    else updates.nickname = v
  }
  if (body.milestones !== undefined) {
    const v = normalizeMilestones(body.milestones, errors)
    if (v) updates.milestones = v
  }
  if (body.promises !== undefined) {
    const v = normalizePromises(body.promises, errors)
    if (v) updates.promises = v
  }
  if (body.memories !== undefined) {
    const v = normalizeMemories(body.memories, errors)
    if (v) updates.memories = v
  }
  if (body.beforePhoto !== undefined) updates.beforePhoto = normalizePhoto(body.beforePhoto, errors, 'Before photo')
  if (body.afterPhoto !== undefined) updates.afterPhoto = normalizePhoto(body.afterPhoto, errors, 'After photo')
  if (body.reasons !== undefined) {
    const v = normalizeReasons(body.reasons, errors)
    if (v) updates.reasons = v
  }
  if (body.loveNote !== undefined) {
    const v = trimString(body.loveNote)
    if (v.length > MAX_NOTE_LEN) errors.push(`Love note cannot be longer than ${MAX_NOTE_LEN} characters`)
    else updates.loveNote = v
  }
  if (body.voiceNote !== undefined) {
    const v = normalizeVoiceNote(body.voiceNote, errors)
    if (v) updates.voiceNote = v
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

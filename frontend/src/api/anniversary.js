const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:2000').replace(/\/$/, '')

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    throw new Error(body?.message || `Request failed (${res.status})`)
  }
  return body
}

export async function uploadAnniversaryPhotos(files) {
  const form = new FormData()
  files.forEach((file) => form.append('photos', file))

  const res = await fetch(`${API_BASE}/api/anniversary/upload`, {
    method: 'POST',
    body: form,
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    throw new Error(body?.message || 'Photo upload failed')
  }
  return body.data
}

export async function uploadAnniversaryVoice(file, durationSeconds = 0) {
  const form = new FormData()
  form.append('voice', file)
  form.append('durationSeconds', String(durationSeconds))

  const res = await fetch(`${API_BASE}/api/anniversary/upload-voice`, {
    method: 'POST',
    body: form,
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    throw new Error(body?.message || 'Voice note upload failed')
  }
  return body.data
}

export async function createAnniversaryGift(payload) {
  const body = await request('/api/anniversary', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return body.data
}

export async function unlockAnniversaryGift(slug, pin) {
  const body = await request(`/api/anniversary/${encodeURIComponent(slug)}/unlock`, {
    method: 'POST',
    body: JSON.stringify({ pin }),
  })
  return body.data
}

export async function getAnniversaryGift(slug) {
  const body = await request(`/api/anniversary/slug/${encodeURIComponent(slug)}`)
  return body.data
}

export function assetUrl(url) {
  if (!url) return ''
  if (/^(https?:|blob:|data:)/i.test(url)) return url
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`
}

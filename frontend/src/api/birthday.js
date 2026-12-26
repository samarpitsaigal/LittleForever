const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:2000').replace(/\/$/, '')

async function request(path, options = {}) {
  const { headers, ...rest } = options
  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: { 'Content-Type': 'application/json', ...headers },
  })

  const body = await res.json().catch(() => null)

  if (!res.ok) {
    throw new Error(body?.message || `Request failed (${res.status})`)
  }

  return body
}

export { API_BASE, request }

export async function uploadPhotos(files) {
  const form = new FormData()
  files.forEach((file) => form.append('photos', file))

  const res = await fetch(`${API_BASE}/api/birthday/upload`, {
    method: 'POST',
    body: form,
  })

  const body = await res.json().catch(() => null)

  if (!res.ok) {
    throw new Error(body?.message || 'Photo upload failed')
  }

  return body.data
}

export async function createGift(payload) {
  const body = await request('/api/birthday', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return body.data
}

export async function unlockGift(slug, pin) {
  const body = await request(`/api/birthday/${encodeURIComponent(slug)}/unlock`, {
    method: 'POST',
    body: JSON.stringify({ pin }),
  })
  return body.data
}

export async function getGift(slug) {
  const body = await request(`/api/birthday/slug/${encodeURIComponent(slug)}`)
  return body.data
}

export async function getGiftByShareSlug(shareSlug) {
  const body = await request(`/api/birthday/share/${encodeURIComponent(shareSlug)}`)
  return body.data
}

export async function unlockGiftByShareSlug(shareSlug, pin) {
  const body = await request(`/api/birthday/share/${encodeURIComponent(shareSlug)}/unlock`, {
    method: 'POST',
    body: JSON.stringify({ pin }),
  })
  return body.data
}

export function assetUrl(url) {
  if (!url) return ''
  if (/^(https?:|blob:|data:)/i.test(url)) return url
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`
}

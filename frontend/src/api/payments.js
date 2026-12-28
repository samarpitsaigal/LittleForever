import { request } from './birthday'

export async function getPublicSettings() {
  const body = await request('/api/settings/public', { cache: 'no-store' })
  return body.data
}

export async function createPaymentOrder(payload, ownerToken) {
  const body = await request('/api/payments/create-order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(ownerToken ? { 'x-owner-token': ownerToken } : {}),
    },
    body: JSON.stringify(payload),
  })
  return body.data
}

export async function createPaymentQr(payload, ownerToken) {
  const body = await request('/api/payments/create-qr', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(ownerToken ? { 'x-owner-token': ownerToken } : {}),
    },
    body: JSON.stringify(payload),
  })
  return body.data
}

export async function getPaymentStatus(giftId, ownerToken, params = {}) {
  const qs = new URLSearchParams({ giftId, ...params })
  const body = await request(`/api/payments/status?${qs.toString()}`, {
    headers: {
      ...(ownerToken ? { 'x-owner-token': ownerToken } : {}),
    },
  })
  return body.data
}

export async function verifyPayment(payload, ownerToken) {
  const body = await request('/api/payments/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(ownerToken ? { 'x-owner-token': ownerToken } : {}),
    },
    body: JSON.stringify(payload),
  })
  return body.data
}

export async function reportPaymentFailure(payload, ownerToken) {
  const body = await request('/api/payments/failed', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(ownerToken ? { 'x-owner-token': ownerToken } : {}),
    },
    body: JSON.stringify(payload),
  })
  return body.data
}



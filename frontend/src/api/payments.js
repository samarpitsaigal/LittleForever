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

export async function qrConfirm(giftId, ownerToken) {
  const body = await request('/api/payments/qr-confirm', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(ownerToken ? { 'x-owner-token': ownerToken } : {}),
    },
    body: JSON.stringify({ giftId }),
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



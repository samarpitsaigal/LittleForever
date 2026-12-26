import crypto from 'node:crypto'

export function generateShareSlug(bytes = 12) {
  // URL-safe, unguessable token (base64url without padding)
  return crypto.randomBytes(bytes).toString('base64url')
}

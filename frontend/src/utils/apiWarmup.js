const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:2000').replace(/\/$/, '')

let lastWarmup = 0

// Free-tier backends can sleep; pinging /api/health early wakes them up
// before the visitor submits a pass or opens a gift link.
export function warmBackend() {
  if (typeof window === 'undefined') return
  const now = Date.now()
  if (now - lastWarmup < 60_000) return
  lastWarmup = now

  try {
    fetch(`${API_BASE}/api/health`, { mode: 'cors', cache: 'no-store' }).catch(() => {
      lastWarmup = 0
    })
  } catch {
    lastWarmup = 0
  }
}

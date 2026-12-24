import { useCallback, useEffect, useRef, useState } from 'react'
import { warmBackend } from '../utils/apiWarmup'

const CACHE_TTL = 10 * 60 * 1000

function readCache(key) {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (Date.now() - parsed.at > CACHE_TTL) {
      sessionStorage.removeItem(key)
      return null
    }
    return parsed.data
  } catch {
    return null
  }
}

function writeCache(key, data) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data }))
  } catch {
    /* ignore storage errors */
  }
}

// Shows the lock gate immediately while public gift info (name, hint, pin length)
// loads in the background and is cached for repeat visits.
export function useGiftInfo(kind, slug, fetcher) {
  const cacheKey = `lf_info_${kind}_${slug || ''}`
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const [info, setInfo] = useState(() => readCache(cacheKey))
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(() => Boolean(readCache(cacheKey)))
  const settledRef = useRef(false)

  useEffect(() => {
    if (!slug) {
      setInfo(null)
      setError('')
      setLoaded(true)
      return undefined
    }

    let active = true
    settledRef.current = false
    setError('')

    const cached = readCache(cacheKey)
    if (cached) {
      setInfo(cached)
      setLoaded(true)
      return undefined
    }

    setInfo(null)
    setLoaded(false)
    warmBackend()

    fetcherRef.current(slug)
      .then((gift) => {
        if (!active || settledRef.current) return
        settledRef.current = true
        setInfo(gift)
        setLoaded(true)
        writeCache(cacheKey, gift)
      })
      .catch((err) => {
        if (!active || settledRef.current) return
        settledRef.current = true
        setError(err?.message || 'This gift could not be found.')
        setLoaded(true)
      })

    return () => {
      active = false
    }
  }, [slug, cacheKey])

  const markSettled = useCallback(() => {
    settledRef.current = true
  }, [])

  return { info, error, loaded, markSettled }
}

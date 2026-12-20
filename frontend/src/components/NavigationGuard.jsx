import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { NavigationGuardContext } from './navigationGuardContext'

const DEFAULT_MESSAGE =
  'You have started filling in this page. Leaving now will take you to another page.'

export function NavigationGuardProvider({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const locationRef = useRef(location)
  const activeRef = useRef(false)
  const pendingRef = useRef(null)
  const [show, setShow] = useState(false)
  const [message, setMessage] = useState(DEFAULT_MESSAGE)

  useEffect(() => {
    locationRef.current = location
  }, [location])

  // Browser back/forward (or a swipe-back gesture) uses popstate instead of a
  // click, so intercept it too and ask before leaving a page being filled in.
  useEffect(() => {
    const onPopState = () => {
      if (!activeRef.current) return
      const current = locationRef.current
      const currentUrl = `${current.pathname}${current.search}${current.hash}`
      const targetUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`
      if (targetUrl === currentUrl) return

      // Bring the router straight back to the current page before showing the dialog.
      navigate(currentUrl, { replace: true })
      pendingRef.current = () => navigate(targetUrl)
      setShow(true)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [navigate])

  // Pages with unsaved work register themselves here.
  const register = useCallback((active, nextMessage) => {
    activeRef.current = Boolean(active)
    setMessage(nextMessage || DEFAULT_MESSAGE)
  }, [])

  // Every guarded navigation goes through here.
  const request = useCallback((action) => {
    if (typeof action !== 'function') return
    if (activeRef.current) {
      pendingRef.current = action
      setShow(true)
    } else {
      action()
    }
  }, [])

  const stay = useCallback(() => {
    pendingRef.current = null
    setShow(false)
  }, [])

  const leave = useCallback(() => {
    const action = pendingRef.current
    pendingRef.current = null
    activeRef.current = false
    setShow(false)
    if (action) action()
  }, [])

  const value = useMemo(() => ({ register, request }), [register, request])

  return (
    <NavigationGuardContext.Provider value={value}>
      {children}
      {show && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="navigation-guard-title"
            className="w-full max-w-md rounded-3xl border border-white/70 bg-white p-7 text-center shadow-2xl"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FCEEF2] text-xl text-[#C81E4C]">
              ♥
            </div>
            <h2
              id="navigation-guard-title"
              className="mt-4 font-serif text-2xl font-bold text-[#1E1E1E]"
            >
              Leave this page?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#6E6365]">{message}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={stay}
                className="rounded-full border border-[#EBCFD7] bg-white px-6 py-3 text-sm font-semibold text-[#7A4355] transition hover:bg-[#FFF7F9] active:scale-95"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={leave}
                className="rounded-full bg-[#C81E4C] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#B01840] active:scale-95"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </NavigationGuardContext.Provider>
  )
}

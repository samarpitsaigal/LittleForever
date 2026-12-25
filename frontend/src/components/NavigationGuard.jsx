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
  const pendingRef = useRef(null) // { kind: 'link', action } | { kind: 'pop' } | null
  const trapPushedRef = useRef(false)
  const allowPopRef = useRef(false)
  const leaveAfterTrapRef = useRef(null) // action to run after trap is consumed
  const [show, setShow] = useState(false)
  const [message, setMessage] = useState(DEFAULT_MESSAGE)

  useEffect(() => {
    locationRef.current = location
  }, [location])

  // Native browser prompt for tab close / refresh / leaving the site.
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!activeRef.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [])

  const pushTrap = useCallback(() => {
    if (trapPushedRef.current) return
    window.history.pushState({ __navGuardTrap: true }, '', window.location.href)
    trapPushedRef.current = true
  }, [])

  // Pages with unsaved work register themselves here.
  const register = useCallback((active, nextMessage) => {
    const nextActive = Boolean(active)
    const wasActive = activeRef.current
    activeRef.current = nextActive
    setMessage(nextMessage || DEFAULT_MESSAGE)

    if (nextActive && !wasActive) {
      pushTrap()
    }
    // When deactivated we leave trapPushedRef as-is; it will be cleaned up
    // the next time popstate fires or when a guarded leave happens.
  }, [pushTrap])

  // Browser back/forward (including Chrome's back arrow).
  useEffect(() => {
    const onPopState = () => {
      if (allowPopRef.current) {
        allowPopRef.current = false
        // If we were consuming a trap before an in-app link navigation, run it now.
        if (leaveAfterTrapRef.current) {
          const action = leaveAfterTrapRef.current
          leaveAfterTrapRef.current = null
          trapPushedRef.current = false
          action()
        }
        return
      }

      if (!activeRef.current) {
        // Not guarding. If this was our leftover trap, let the browser continue back.
        if (trapPushedRef.current) {
          trapPushedRef.current = false
          // The trap was popped naturally; nothing else to do.
        }
        return
      }

      // User pressed back while form is dirty. Re-arm trap and show confirm dialog.
      const current = locationRef.current
      const currentUrl = `${current.pathname}${current.search}${current.hash}`
      window.history.pushState({ __navGuardTrap: true }, '', currentUrl)
      trapPushedRef.current = true

      pendingRef.current = { kind: 'pop' }
      setShow(true)
    }

    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Every guarded in-app navigation goes through here.
  const request = useCallback((action) => {
    if (typeof action !== 'function') return
    if (activeRef.current) {
      pendingRef.current = { kind: 'link', action }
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
    const pending = pendingRef.current
    pendingRef.current = null
    activeRef.current = false
    setShow(false)

    if (!pending) return

    if (pending.kind === 'pop') {
      // Consume our trap, then go to the real previous page.
      trapPushedRef.current = false
      allowPopRef.current = true
      window.history.go(-2)
      return
    }

    if (pending.kind === 'link') {
      if (trapPushedRef.current) {
        // Consume the trap first, then run the in-app navigation.
        leaveAfterTrapRef.current = pending.action
        allowPopRef.current = true
        window.history.back()
      } else {
        pending.action()
      }
    }
  }, [])

  const value = useMemo(() => ({ register, request }), [register, request])

  return (
    <NavigationGuardContext.Provider value={value}>
      {children}
      {show && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[radial-gradient(ellipse_at_center,rgba(74,18,34,0.35),rgba(20,10,14,0.62))] px-4 backdrop-blur-md"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="navigation-guard-title"
            className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-[#F3D7DF] bg-gradient-to-br from-[#FFF9FA] via-[#FFF1F4] to-[#FFE9EE] p-8 text-center shadow-[0_30px_90px_-20px_rgba(166,23,49,0.45)]"
          >
            <div className="pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full bg-gradient-to-br from-[#F9C9D6]/70 to-[#F4B8C9]/20 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-14 -left-10 h-36 w-36 rounded-full bg-gradient-to-tr from-[#F7DCC6]/70 to-[#FBEBD9]/20 blur-2xl" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#D94B6A] via-[#C81E4C] to-[#E8A07A]" />

            <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C81E4C] to-[#E88AA1] text-white shadow-[0_12px_28px_-8px_rgba(200,30,76,0.7)] ring-4 ring-[#FCE8ED]">
              <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 8v5" />
                <path d="M12 16h.01" />
                <path d="M10.3 4.5l-7.4 12.8A2 2 0 004.6 20h14.8a2 2 0 001.7-2.7l-7.4-12.8a2 2 0 00-3.4 0Z" />
              </svg>
            </div>

            <p className="relative mt-5 text-[11px] font-semibold uppercase tracking-[0.32em] text-[#C45A74]">
              Unsaved changes
            </p>
            <h2
              id="navigation-guard-title"
              className="relative mt-2 bg-gradient-to-r from-[#8F1232] via-[#C81E4C] to-[#D96A84] bg-clip-text font-serif text-3xl font-bold tracking-tight text-transparent"
            >
              Leave this page?
            </h2>
            <p className="relative mt-3 text-sm leading-7 text-[#6B4A55]">
              {message}
            </p>
            <p className="relative mt-2 text-xs font-medium text-[#A06A7A]">
              Your progress will be lost if you leave now.
            </p>

            <div className="relative mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={stay}
                className="inline-flex items-center justify-center rounded-full border border-[#EBC7D2] bg-white/80 px-7 py-3.5 text-sm font-semibold text-[#8A3F57] shadow-sm backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#DFA7B8] hover:bg-[#FFF7F9] hover:shadow-md active:scale-[0.98]"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={leave}
                className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#B81743] via-[#C81E4C] to-[#E06A86] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(200,30,76,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-10px_rgba(200,30,76,0.85)] active:scale-[0.98]"
              >
                Leave page
              </button>
            </div>
          </div>
        </div>
      )}
    </NavigationGuardContext.Provider>
  )
}

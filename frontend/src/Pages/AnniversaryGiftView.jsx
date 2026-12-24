import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { assetUrl, getAnniversaryGift, unlockAnniversaryGift } from '../api/anniversary'
import { useGiftInfo } from '../hooks/useGiftInfo'
import BirthdayTransition from '../components/BirthdayTransition'
import MagicHoldGate from '../components/MagicHoldGate'
import { playChime, playClick, playTick } from '../utils/sfx'
import { lockBodyScroll } from '../utils/scrollLock'

function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
}

const CELEBRATION_BITS = Array.from({ length: 24 }).map((_, i) => ({
  id: i,
  left: 2 + ((i * 37) % 96),
  icon: ['♥', '❤', '✦', '❀', '♥'][i % 5],
  delay: (i % 8) * 0.18,
  duration: 3 + (i % 5) * 0.35,
  size: 14 + ((i * 7) % 18),
}))

function CelebrationHearts() {
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {CELEBRATION_BITS.map((bit) => (
        <motion.span
          key={bit.id}
          className="absolute top-0 select-none text-[#E7A9BA]"
          style={{ left: `${bit.left}%`, fontSize: bit.size }}
          initial={{ y: '-10vh', opacity: 0, rotate: 0 }}
          animate={{ y: '110vh', opacity: [0, 0.9, 0.9, 0], rotate: 360 }}
          transition={{ duration: bit.duration, delay: bit.delay, ease: 'linear' }}
        >
          {bit.icon}
        </motion.span>
      ))}
    </div>
  )
}

const ANNIVERSARY_GATE_SPARKLES = [
  { icon: '✦', left: '12%', top: '18%', size: 'text-xl', dur: 4.2, delay: 0 },
  { icon: '♥', left: '88%', top: '24%', size: 'text-lg', dur: 5, delay: 0.9 },
  { icon: '✨', left: '18%', top: '76%', size: 'text-base', dur: 4.8, delay: 1.3 },
  { icon: '💕', left: '86%', top: '72%', size: 'text-xl', dur: 6, delay: 0.4 },
  { icon: '✦', left: '6%', top: '48%', size: 'text-sm', dur: 3.9, delay: 1.7 },
  { icon: '♥', left: '94%', top: '50%', size: 'text-sm', dur: 4.5, delay: 0.6 },
]

function AnniversaryHeartIcon() {
  return (
    <motion.svg
      viewBox="0 0 80 80"
      className="relative h-[3.5rem] w-[3.5rem] drop-shadow-[0_8px_14px_rgba(140,30,60,0.25)]"
      aria-hidden="true"
      animate={{ y: [0, -4, 0], scale: [1, 1.04, 1] }}
      transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
    >
      <defs>
        <linearGradient id="anniv-heart-body" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F9A8BF" />
          <stop offset="48%" stopColor="#E86A8A" />
          <stop offset="100%" stopColor="#C81E4C" />
        </linearGradient>
        <linearGradient id="anniv-heart-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FBE0B4" />
          <stop offset="55%" stopColor="#E8B07A" />
          <stop offset="100%" stopColor="#D68C5E" />
        </linearGradient>
        <radialGradient id="anniv-heart-shadow">
          <stop offset="0%" stopColor="#A61731" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#A61731" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="40" cy="68" rx="22" ry="5" fill="url(#anniv-heart-shadow)" />

      {/* Layered gradient heart */}
      <path
        d="M40 63 C40 63 16 49 16 33 C16 23.5 23.5 18 31.5 19.5 C36.5 20.5 39 24 40 27 C41 24 43.5 20.5 48.5 19.5 C56.5 18 64 23.5 64 33 C64 49 40 63 40 63 Z"
        fill="url(#anniv-heart-body)"
        stroke="#9E1239"
        strokeOpacity="0.28"
        strokeWidth="1"
      />
      <path
        d="M25 31 C25 26 29 23 33 23.5 C35 23.8 36.5 25 37.5 26.5"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.6"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M40 56 C40 56 23 46 23 34 C23 29 26 26.5 30 27 C33 27.4 35 29.4 36 31 C36.8 29 38 27 40 27 C42 27 43.2 29 44 31 C45 29.4 47 27.4 50 27 C54 26.5 57 29 57 34 C57 46 40 56 40 56 Z"
        fill="#FFFFFF"
        fillOpacity="0.12"
      />

      {/* Gold intertwined rings / sparkle at center */}
      <motion.g
        style={{ transformOrigin: '40px 39px' }}
        animate={{ scale: [1, 1.12, 1], rotate: [0, 8, 0, -8, 0] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle cx="36.5" cy="39" r="5.5" fill="none" stroke="url(#anniv-heart-gold)" strokeWidth="2" />
        <circle cx="43.5" cy="39" r="5.5" fill="none" stroke="url(#anniv-heart-gold)" strokeWidth="2" />
      </motion.g>

      {/* Sparkles */}
      {[
        { x: 11, y: 18, s: 0.95, delay: 0 },
        { x: 69, y: 21, s: 0.8, delay: 0.7 },
        { x: 68, y: 56, s: 0.7, delay: 1.3 },
        { x: 12, y: 54, s: 0.65, delay: 0.4 },
      ].map((sp, i) => (
        <g key={i} transform={`translate(${sp.x} ${sp.y}) scale(${sp.s})`}>
          <motion.path
            d="M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z"
            fill={i % 2 === 0 ? '#E8B07A' : '#E86A8A'}
            animate={{ opacity: [0.25, 1, 0.25], scale: [0.8, 1.25, 0.8] }}
            transition={{ duration: 2.4, repeat: Infinity, delay: sp.delay, ease: 'easeInOut' }}
            style={{ transformOrigin: '0px 0px' }}
          />
        </g>
      ))}
    </motion.svg>
  )
}

function LockedGate({ coupleName, partnerName, hint, pinLength, error, shake, value, onChange, onSubmit, isLoading }) {
  const title = coupleName && partnerName ? `${coupleName} & ${partnerName}` : 'Your anniversary surprise'
  return (
    <div
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-6 py-12 sm:py-16"
      style={{
        background:
          'radial-gradient(circle at 16% 15%, rgba(253,214,225,0.85) 0%, transparent 42%), radial-gradient(circle at 86% 82%, rgba(253,224,196,0.8) 0%, transparent 46%), linear-gradient(160deg, #FFF8F3 0%, #FBE4EB 48%, #FAEBDD 100%)',
      }}
    >
      <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-[#F3C9D4]/60 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-[#F7D9B8]/55 blur-3xl" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/35 blur-3xl" />

      {ANNIVERSARY_GATE_SPARKLES.map((s, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className={`pointer-events-none absolute ${s.size} text-[#E07595]/60`}
          style={{ left: s.left, top: s.top }}
          animate={{ y: [0, -18, 0], rotate: [0, i % 2 ? 12 : -12, 0], opacity: [0.35, 0.9, 0.35] }}
          transition={{ duration: s.dur, repeat: Infinity, delay: s.delay, ease: 'easeInOut' }}
        >
          {s.icon}
        </motion.span>
      ))}

      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md"
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 rounded-[2.6rem] opacity-60 blur-2xl"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(232,106,138,0.45), rgba(246,193,143,0.5), rgba(255,255,255,0.25), rgba(232,106,138,0.45))',
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        />

        <div
          className={`relative rounded-[2rem] p-[1.5px] shadow-[0_35px_90px_-30px_rgba(166,23,49,0.45)] ${
            shake ? 'animate-shake' : ''
          }`}
          style={{
            background:
              'linear-gradient(145deg, rgba(255,255,255,0.95), rgba(232,106,138,0.6), rgba(232,176,122,0.65), rgba(255,255,255,0.95))',
          }}
        >
          <div
            className="relative overflow-hidden rounded-[calc(2rem-1.5px)] px-6 py-8 text-center backdrop-blur-xl sm:px-9 sm:py-10"
            style={{
              background:
                'linear-gradient(165deg, rgba(255,255,255,0.95) 0%, rgba(255,244,247,0.88) 52%, rgba(255,248,238,0.92) 100%)',
            }}
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-[1.5rem] border border-[#F0D3DC]/75" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-[3px] rounded-b-full"
              style={{ background: 'linear-gradient(90deg, transparent, #E86A8A, #E8B07A, #E86A8A, transparent)' }}
            />
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-18deg]"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.75), transparent)' }}
              animate={{ x: ['0%', '320%'] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.8 }}
            />
            <span aria-hidden="true" className="pointer-events-none absolute left-6 top-7 text-sm text-[#E8A3B5]/60">✦</span>
            <span aria-hidden="true" className="pointer-events-none absolute right-7 top-10 text-xs text-[#E8A3B5]/60">♥</span>

            <div className="relative mx-auto mb-2 flex h-[4.75rem] w-[4.75rem] items-center justify-center">
              <motion.span
                className="pointer-events-none absolute inset-0 rounded-full shadow-[0_14px_34px_-10px_rgba(201,30,76,0.45)]"
                style={{ background: 'linear-gradient(135deg, #F9B9CC 0%, #E86A8A 50%, #E8B07A 100%)' }}
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.span
                className="pointer-events-none absolute inset-0 rounded-full border border-[#E86A8A]/60"
                animate={{ scale: [1, 1.42], opacity: [0.7, 0] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeOut' }}
              />
              <AnniversaryHeartIcon />
              <motion.span
                aria-hidden="true"
                className="absolute -bottom-1 -left-1 text-xs text-[#D99B6C]"
                animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 2.6, repeat: Infinity, delay: 0.7, ease: 'easeInOut' }}
              >
                ♥
              </motion.span>
            </div>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="relative mt-5 text-[11px] font-bold uppercase tracking-[0.35em]"
              style={{
                background: 'linear-gradient(90deg, #A61731, #E86A8A, #D99B6C)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Anniversary gift locked
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ delay: 0.32, duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="relative mt-3 font-serif text-3xl font-bold leading-tight tracking-tight sm:text-4xl"
              style={{
                background: 'linear-gradient(120deg, #9E1239 0%, #C81E4C 38%, #E86A8A 68%, #D99B6C 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              A surprise for {title}
            </motion.h1>

            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.5, duration: 0.7, ease: 'easeOut' }}
              className="relative mx-auto mt-4 h-[2px] w-24 rounded-full"
              style={{ background: 'linear-gradient(90deg, transparent, #E86A8A, #E8B07A, transparent)' }}
            />

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.55, duration: 0.6 }}
              className="relative mt-3 text-sm leading-relaxed text-[#6E5A61]"
            >
              Enter the secret pass to open this <span className="font-semibold text-[#A61731]">anniversary gift</span>.
            </motion.p>

            <form onSubmit={onSubmit} className="relative mt-7">
              <div
                className="rounded-2xl p-[1.5px] transition-all duration-300 focus-within:shadow-[0_0_0_4px_rgba(232,106,138,0.16)]"
                style={{ background: 'linear-gradient(120deg, #E8B6C5, #E86A8A, #E8B07A)' }}
              >
                <motion.input
                  autoFocus
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  value={value}
                  onChange={(e) => onChange(e.target.value)}
                  maxLength={pinLength}
                  placeholder={'•'.repeat(pinLength)}
                  animate={shake ? { x: [0, -10, 10, -8, 8, -4, 4, 0] } : { x: 0 }}
                  transition={{ duration: 0.4 }}
                  className="w-full rounded-[calc(1rem-1.5px)] bg-white/95 px-4 py-3.5 text-center text-lg font-semibold tracking-[0.5em] text-[#7A1B36] placeholder-[#D8BCC5] outline-none"
                />
              </div>
              <p className="mt-2 text-right text-xs font-medium tabular-nums text-[#9A7F87]">{value.length}/{pinLength} digits</p>
              {hint && (
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#F0D6DF] bg-white/70 px-3.5 py-1.5 text-xs text-[#8A6E77]">
                  <span aria-hidden="true" className="text-[#E86A8A]">✦</span>
                  Hint: <span className="font-semibold text-[#A61731]">{hint}</span>
                </p>
              )}
              {error && <p className="mt-3 text-sm font-semibold text-[#C81E4C]" role="alert">{error}</p>}
              <button
                type="submit"
                disabled={isLoading || value.length !== pinLength}
                className="relative mt-6 inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl px-6 py-3.5 text-sm font-semibold shadow-[0_12px_28px_-10px_rgba(200,30,76,0.7)] transition-all hover:shadow-[0_16px_34px_-10px_rgba(200,30,76,0.85)] active:scale-[0.99] disabled:cursor-not-allowed disabled:shadow-none"
                style={{
                  background:
                    value.length === pinLength && !isLoading
                      ? 'linear-gradient(120deg, #B81845 0%, #C81E4C 35%, #E86A8A 70%, #DF9A6B 100%)'
                      : 'linear-gradient(120deg, #E6DFE0, #DDD5D6)',
                  color: value.length === pinLength && !isLoading ? '#fff' : '#9E9795',
                }}
              >
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/30 to-transparent"
                  animate={{ x: ['0%', '420%'] }}
                  transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.6 }}
                />
                <span className="relative">{isLoading ? 'Unlocking...' : 'Unlock the gift'}</span>
                {!isLoading && <span aria-hidden="true" className="relative">♥</span>}
              </button>
            </form>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function BeforeAfter({ beforeSrc, afterSrc }) {
  const wrapRef = useRef(null)
  const [pos, setPos] = useState(56)
  const [dragging, setDragging] = useState(false)
  const [wrapW, setWrapW] = useState(0)
  const measure = () => { const w = wrapRef.current?.offsetWidth || 0; if (w) setWrapW(w) }
  const setFromClientX = (clientX) => {
    const rect = wrapRef.current?.getBoundingClientRect()
    if (!rect) return
    const next = ((clientX - rect.left) / rect.width) * 100
    setPos(Math.max(0, Math.min(100, next)))
  }
  const onPointerDown = (e) => { if (!beforeSrc || !afterSrc) return; e.preventDefault(); measure(); e.currentTarget.setPointerCapture?.(e.pointerId); setDragging(true); setFromClientX(e.clientX) }
  const onPointerMove = (e) => { if (!dragging) return; setFromClientX(e.clientX) }
  const onPointerUp = () => setDragging(false)
  const hasBoth = Boolean(beforeSrc && afterSrc)
  if (!beforeSrc && !afterSrc) return null
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div
        ref={wrapRef}
        className={`relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] border border-white/80 bg-[#F8F1F3] shadow-[0_24px_60px_-24px_rgba(120,50,70,0.45)] ${hasBoth ? 'cursor-ew-resize touch-none select-none' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        style={{ touchAction: hasBoth ? 'none' : 'auto' }}
      >
        {afterSrc && <img src={afterSrc} alt="After" className="absolute inset-0 h-full w-full object-cover" draggable={false} onLoad={measure} />}
        {beforeSrc && (
          <div className="absolute inset-0 overflow-hidden" style={{ width: hasBoth ? `${pos}%` : '100%' }}>
            <img src={beforeSrc} alt="Before" className="absolute inset-0 h-full max-w-none object-cover" style={{ width: wrapW && hasBoth ? `${wrapW}px` : '100%' }} draggable={false} onLoad={measure} />
          </div>
        )}
        {hasBoth && (
          <>
            <div className="pointer-events-none absolute inset-y-0 z-10" style={{ left: `${pos}%` }}>
              <div className="absolute inset-y-0 -translate-x-1/2 w-[3px] bg-white shadow-[0_0_0_1px_rgba(200,30,76,0.15)]" />
            </div>
            <div className={`absolute top-1/2 z-20 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-[#C81E4C] text-white shadow ${dragging ? 'scale-95' : ''}`} style={{ left: `${pos}%` }}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 7 4 12l4 5" /><path d="M16 7l4 5-4 5" /></svg>
            </div>
            <div className="pointer-events-none absolute left-4 top-4 z-10 rounded-full bg-black/35 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-sm">Before</div>
            <div className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-[#C81E4C]/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-sm">After</div>
          </>
        )}
      </div>
    </div>
  )
}

const ANNIVERSARY_IMAGE = '/Anniversary/pink.jpeg'
const ANNIVERSARY_IMAGE_WIDE = '/Anniversary/pink1%20.jpeg'
const ANNIVERSARY_VIDEO = '/Anniversary/6e2dca96499f0bbbe158b7b5b987e6b8_720w.mp4'
const SCENE_VARIANTS = {
  intro: {
    enter: { opacity: 0, y: 60, scale: 0.92 },
    center: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1],
        when: 'beforeChildren',
        staggerChildren: 0.12,
        delayChildren: 0.05,
      },
    },
    exit: { opacity: 0, y: -50, scale: 0.95, transition: { duration: 0.3 } },
  },
  journey: {
    enter: { opacity: 0, x: 80 },
    center: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
        when: 'beforeChildren',
        staggerChildren: 0.1,
      },
    },
    exit: { opacity: 0, x: -80, transition: { duration: 0.3 } },
  },
  then: {
    enter: { opacity: 0, scale: 0.92, y: 30 },
    center: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
        when: 'beforeChildren',
        staggerChildren: 0.12,
      },
    },
    exit: { opacity: 0, scale: 1.04, transition: { duration: 0.3 } },
  },
  memories: {
    enter: { opacity: 0, x: 120, rotate: 6 },
    center: {
      opacity: 1,
      x: 0,
      rotate: 0,
      transition: {
        type: 'spring',
        stiffness: 90,
        damping: 15,
        when: 'beforeChildren',
        staggerChildren: 0.07,
      },
    },
    exit: { opacity: 0, x: -120, rotate: -6, transition: { duration: 0.3 } },
  },
  reasons: {
    enter: { opacity: 0, y: 50 },
    center: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
        when: 'beforeChildren',
        staggerChildren: 0.1,
      },
    },
    exit: { opacity: 0, y: -40, transition: { duration: 0.3 } },
  },
  promises: {
    enter: { opacity: 0, scale: 0.9 },
    center: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
        when: 'beforeChildren',
        staggerChildren: 0.1,
      },
    },
    exit: { opacity: 0, scale: 1.05, transition: { duration: 0.3 } },
  },
  note: {
    enter: { opacity: 0, y: 60, rotateX: -25, transformPerspective: 1000 },
    center: {
      opacity: 1,
      y: 0,
      rotateX: 0,
      transformPerspective: 1000,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1],
        when: 'beforeChildren',
        staggerChildren: 0.12,
      },
    },
    exit: { opacity: 0, y: -40, rotateX: 20, transformPerspective: 1000, transition: { duration: 0.32 } },
  },
  voice: {
    enter: { opacity: 0, y: 45, scale: 0.94 },
    center: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
        when: 'beforeChildren',
        staggerChildren: 0.12,
      },
    },
    exit: { opacity: 0, y: -35, transition: { duration: 0.3 } },
  },
  video: {
    enter: { opacity: 0, scale: 0.94, y: 30 },
    center: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
        when: 'beforeChildren',
        staggerChildren: 0.12,
      },
    },
    exit: { opacity: 0, scale: 1.04, transition: { duration: 0.3 } },
  },
  finale: {
    enter: { opacity: 0, scale: 0.8, y: 30 },
    center: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        type: 'spring',
        stiffness: 140,
        damping: 12,
        when: 'beforeChildren',
        staggerChildren: 0.12,
        delayChildren: 0.05,
      },
    },
    exit: { opacity: 0, scale: 1.1, transition: { duration: 0.3 } },
  },
}

const CHILD_VARIANTS = {
  enter: { opacity: 0, y: 22 },
  center: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
  exit: { opacity: 0, y: -14, transition: { duration: 0.2 } },
}

const FINALE_SPARKS = [
  { left: '5%', top: '18%', size: 18, delay: 0, dur: 2.6, icon: '✦' },
  { left: '14%', top: '68%', size: 13, delay: 0.5, dur: 3.1, icon: '♥' },
  { left: '27%', top: '8%', size: 12, delay: 0.9, dur: 2.8, icon: '❀' },
  { left: '79%', top: '12%', size: 16, delay: 0.3, dur: 3.3, icon: '✦' },
  { left: '90%', top: '60%', size: 14, delay: 0.7, dur: 2.5, icon: '♥' },
  { left: '72%', top: '82%', size: 11, delay: 1.1, dur: 3, icon: '❀' },
  { left: '38%', top: '90%', size: 15, delay: 0.2, dur: 2.9, icon: '✦' },
  { left: '58%', top: '5%', size: 10, delay: 1.4, dur: 3.4, icon: '♥' },
]

function SceneDecor() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {FINALE_SPARKS.map((spark, i) => (
        <motion.span
          key={i}
          className="absolute select-none text-[#E7A9BA]/70"
          style={{ left: spark.left, top: spark.top, fontSize: spark.size }}
          animate={{ y: [0, -16, 0], opacity: [0.3, 1, 0.3], rotate: [0, 18, 0] }}
          transition={{ duration: spark.dur, delay: spark.delay, repeat: Infinity, ease: 'easeInOut' }}
        >
          {spark.icon === '♥' || spark.icon === '❤' ? <HeartIcon className="h-[1em] w-[1em]" /> : spark.icon}
        </motion.span>
      ))}
    </div>
  )
}

// Full-screen canvas shred: the anniversary image starts as tiny scattered
// pieces and the pieces fly back together to form the complete picture.
function ImageShredCanvas({ src, wideSrc, className = '' }) {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const mobile = useIsMobile(640)
  const activeSrc = mobile || !wideSrc ? src : wideSrc

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return undefined

    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let raf = 0
    let disposed = false
    let startTime = 0

    const drawStatic = (img, w, h) => {
      const scale = Math.min(w / img.width, h / img.height)
      const dw = img.width * scale
      const dh = img.height * scale
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
    }

    const loadAndPlay = () => {
      const rect = wrap.getBoundingClientRect()
      const w = Math.max(1, Math.floor(rect.width))
      const h = Math.max(1, Math.floor(rect.height))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        if (disposed) return
        const off = document.createElement('canvas')
        off.width = Math.floor(w * dpr)
        off.height = Math.floor(h * dpr)
        const o = off.getContext('2d')
        if (!o) {
          drawStatic(img, w, h)
          return
        }

        o.setTransform(dpr, 0, 0, dpr, 0, 0)

        // Blurred cover fill first, so there are never empty bars on any screen size.
        const cover = Math.max(w / img.width, h / img.height)
        o.save()
        o.filter = 'blur(26px)'
        o.globalAlpha = 0.9
        o.drawImage(img, (w - img.width * cover) / 2, (h - img.height * cover) / 2, img.width * cover, img.height * cover)
        o.restore()

        // Mobile: portrait cover-fit (full screen, as before).
        // Desktop: scale to the full screen width and crop vertically so the
        // image reads as a wide horizontal banner instead of a tall portrait.
        const narrow = w < 640
        const fitScale = Math.max(w / img.width, h / img.height)
        const dw = img.width * fitScale
        const dh = img.height * fitScale
        const dx = (w - dw) / 2
        const dy = narrow ? (h - dh) / 2 : (h - dh) * 0.38
        o.drawImage(img, dx, dy, dw, dh)

        // Soft dark film so the wish text on top stays readable.
        o.fillStyle = 'rgba(40, 10, 22, 0.24)'
        o.fillRect(0, 0, w, h)

        const cols = Math.max(8, Math.min(34, Math.round(w / 34)))
        const rows = Math.max(10, Math.min(34, Math.round(h / 34)))
        const bw = w / cols
        const bh = h / rows
        const blocks = []
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const angle = (Math.random() - 0.5) * 1.2
            const dist = Math.max(w, h) * (0.35 + Math.random() * 0.75)
            const a = Math.random() * Math.PI * 2
            blocks.push({
              x: c * bw,
              y: r * bh,
              w: bw + 0.6,
              h: bh + 0.6,
              sx: Math.cos(a) * dist,
              sy: Math.sin(a) * dist,
              sr: angle,
              delay: Math.random() * 0.2 + (c / cols) * 0.25 + (r / rows) * 0.2,
            })
          }
        }

        const duration = 1800
        const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)
        startTime = performance.now()

        const draw = (now) => {
          if (disposed) return
          const elapsed = now - startTime
          ctx.clearRect(0, 0, w, h)
          let done = true

          for (let i = 0; i < blocks.length; i++) {
            const b = blocks[i]
            const local = (elapsed - b.delay * 1000) / duration
            const t = Math.max(0, Math.min(1, local))
            if (t < 1) done = false
            const e = easeOutCubic(t)
            const dx = b.sx * (1 - e)
            const dy = b.sy * (1 - e)
            const rot = b.sr * (1 - e)
            const alpha = Math.max(0, Math.min(1, t * 2.4))

            ctx.save()
            ctx.globalAlpha = alpha
            ctx.translate(b.x + b.w / 2 + dx, b.y + b.h / 2 + dy)
            ctx.rotate(rot)
            ctx.translate(-(b.w / 2), -(b.h / 2))
            ctx.drawImage(off, b.x * dpr, b.y * dpr, b.w * dpr, b.h * dpr, 0, 0, b.w, b.h)
            ctx.restore()
          }

          if (done) {
            ctx.clearRect(0, 0, w, h)
            ctx.drawImage(off, 0, 0, w, h)
            return
          }
          raf = window.requestAnimationFrame(draw)
        }

        raf = window.requestAnimationFrame(draw)
      }
      img.onerror = () => {
        if (!disposed) drawStatic(img, w, h)
      }
      img.src = activeSrc
    }

    loadAndPlay()
    const onResize = () => {
      window.cancelAnimationFrame(raf)
      loadAndPlay()
    }
    window.addEventListener('resize', onResize)

    return () => {
      disposed = true
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [activeSrc])

  return (
    <div ref={wrapRef} className={`relative h-full w-full ${className}`}>
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url("${activeSrc}")` }}
        aria-hidden="true"
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" role="img" aria-label="Happy Anniversary" />
    </div>
  )
}

function useIsMobile(breakpoint = 768) {
  const [mobile, setMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < breakpoint : false))
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`)
    const onChange = (e) => setMobile(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [breakpoint])
  return mobile
}

function SceneEyebrow({ children }) {
  return (
    <motion.p variants={CHILD_VARIANTS} className="text-center text-xs font-semibold uppercase tracking-[0.35em] text-[#A61731]">
      {children}
    </motion.p>
  )
}

function SceneTitle({ children }) {
  return (
    <motion.h2 variants={CHILD_VARIANTS} className="mt-3 text-center font-serif text-3xl font-bold text-[#5A2D3A] sm:text-4xl">
      {children}
    </motion.h2>
  )
}

function HeartIcon({ className = '', style }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor" aria-hidden="true">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  )
}

function IntroScene({ data }) {
  const coupleName = data.coupleName || ''
  const partnerName = data.partnerName || ''
  const hasNames = coupleName || partnerName

  return (
    <div className="relative h-full w-full">
      <ImageShredCanvas src={ANNIVERSARY_IMAGE} wideSrc={ANNIVERSARY_IMAGE_WIDE} />

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-5 pb-16 text-center sm:px-10 sm:pb-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(58,14,28,0.5)_0%,rgba(58,14,28,0.18)_48%,transparent_78%)]" />

        <motion.p
          initial={{ opacity: 0, y: 12, letterSpacing: '0.7em' }}
          animate={{ opacity: 1, y: 0, letterSpacing: '0.32em' }}
          transition={{ duration: 1.1, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex items-center gap-3 text-[10px] font-semibold uppercase text-[#FFE3BC]/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.6)] sm:gap-4 sm:text-xs"
        >
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#FFD9A8]/80 sm:w-12" />
          Forever &amp; Always
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#FFD9A8]/80 sm:w-12" />
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 32, scale: 0.9, filter: 'blur(12px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1.1, delay: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="relative mt-3 flex flex-col items-center leading-none sm:mt-4"
        >
          <motion.span
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1, ease: [0.22, 1, 0.36, 1] }}
            className="block bg-clip-text text-5xl leading-[0.85] text-transparent sm:text-7xl md:text-8xl"
            style={{
              fontFamily: "'Great Vibes', cursive",
              backgroundImage: 'linear-gradient(180deg, #fff7e6 0%, #ffd9d9 45%, #f3a6b8 100%)',
              filter: 'drop-shadow(0 0 14px rgba(255,224,178,0.85)) drop-shadow(0 4px 12px rgba(130,15,50,0.55))',
            }}
          >
            Happy
          </motion.span>
          <motion.span
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.25, ease: [0.22, 1, 0.36, 1] }}
            className="-mt-2 block bg-clip-text text-5xl leading-[1.05] text-transparent sm:text-7xl md:text-9xl"
            style={{
              fontFamily: "'Great Vibes', cursive",
              backgroundImage: 'linear-gradient(180deg, #fff7e6 0%, #ffd9d9 45%, #f3a6b8 100%)',
              filter: 'drop-shadow(0 0 16px rgba(255,224,178,0.9)) drop-shadow(0 4px 14px rgba(130,15,50,0.6))',
            }}
          >
            Anniversary
          </motion.span>
        </motion.h1>

        {hasNames && (
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.6, ease: [0.16, 1, 0.3, 1] }}
            className="relative mt-5 flex w-full flex-row flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:mt-7 sm:gap-x-5"
          >
            {coupleName && (
              <motion.span
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                className="bg-gradient-to-r from-[#FFD1A9] via-[#FFF1C9] to-[#FFB6C9] bg-clip-text font-serif text-2xl font-bold italic tracking-wide text-transparent drop-shadow-[0_4px_18px_rgba(255,170,190,0.55)] sm:text-4xl lg:text-5xl"
              >
                {coupleName}
              </motion.span>
            )}

            {coupleName && partnerName && (
              <motion.span
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: [1, 1.32, 1], rotate: [0, -10, 10, 0] }}
                transition={{ opacity: { duration: 0.5, delay: 1.95 }, scale: { duration: 1.2, delay: 2.1, repeat: Infinity, ease: 'easeInOut' }, rotate: { duration: 1.2, delay: 2.1, repeat: Infinity, ease: 'easeInOut' } }}
                className="inline-flex items-center justify-center text-[#FF6D98] drop-shadow-[0_0_18px_rgba(255,109,152,0.9)] sm:mx-1"
                aria-hidden="true"
              >
                <svg viewBox="0 0 24 24" className="h-7 w-7 sm:h-10 sm:w-10" fill="currentColor">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </motion.span>
            )}

            {partnerName && (
              <motion.span
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                className="bg-gradient-to-r from-[#FFB6C9] via-[#FFF1C9] to-[#FFD1A9] bg-clip-text font-serif text-2xl font-bold italic tracking-wide text-transparent drop-shadow-[0_4px_18px_rgba(255,170,190,0.55)] sm:text-4xl lg:text-5xl"
              >
                {partnerName}
              </motion.span>
            )}
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.9, delay: 2.1, ease: 'easeOut' }}
          className="relative mt-6 flex w-48 items-center justify-center sm:mt-8 sm:w-72"
          aria-hidden="true"
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#FFD9A8]/80" />
          <motion.span
            animate={{ rotate: 45, scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="mx-3 h-2 w-2 bg-[#FFE3BC] shadow-[0_0_14px_#FFD9A8]"
          />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#FFD9A8]/80" />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.9, delay: 2.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative mt-4 font-script text-base text-[#FFE9EE]/90 drop-shadow-[0_3px_12px_rgba(0,0,0,0.6)] sm:text-xl"
        >
          Every moment with you is my favourite.
        </motion.p>
      </div>
    </div>
  )
}

function JourneyPathCanvas({ count }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let raf = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const w = parent.clientWidth
      const h = parent.clientHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()

    const hearts = Array.from({ length: 12 }).map((_, i) => ({
      t: Math.random(),
      speed: 0.00012 + Math.random() * 0.00018,
      drift: 18 + Math.random() * 28,
      size: 7 + Math.random() * 8,
      alpha: 0.18 + Math.random() * 0.35,
      phase: i * 0.7,
    }))

    const start = performance.now()
    const draw = (now) => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) {
        raf = window.requestAnimationFrame(draw)
        return
      }
      ctx.clearRect(0, 0, w, h)
      const x = w < 520 ? 20 : 28
      const top = 20
      const bottom = h - 24
      const span = Math.max(1, bottom - top)

      // Ambient glow behind path
      const glow = ctx.createLinearGradient(0, top, 0, bottom)
      glow.addColorStop(0, 'rgba(231,169,186,0)')
      glow.addColorStop(0.35, 'rgba(200,30,76,0.12)')
      glow.addColorStop(1, 'rgba(231,169,186,0)')
      ctx.fillStyle = glow
      ctx.fillRect(x - 18, top, 36, span)

      // Main path
      const grad = ctx.createLinearGradient(0, top, 0, bottom)
      grad.addColorStop(0, 'rgba(231,169,186,0.15)')
      grad.addColorStop(0.25, 'rgba(200,30,76,0.75)')
      grad.addColorStop(0.75, 'rgba(200,30,76,0.55)')
      grad.addColorStop(1, 'rgba(231,169,186,0.1)')
      ctx.save()
      ctx.strokeStyle = grad
      ctx.lineWidth = 2.5
      ctx.lineCap = 'round'
      ctx.shadowColor = 'rgba(200,30,76,0.35)'
      ctx.shadowBlur = 14
      ctx.beginPath()
      ctx.moveTo(x, top)
      const steps = Math.max(24, count * 16)
      for (let i = 1; i <= steps; i++) {
        const t = i / steps
        const y = top + span * t
        const wobble = Math.sin(t * Math.PI * 3 + now * 0.0009) * 7
        ctx.lineTo(x + wobble, y)
      }
      ctx.stroke()
      ctx.restore()

      // Soft dotted echo
      ctx.save()
      ctx.strokeStyle = 'rgba(231,169,186,0.35)'
      ctx.lineWidth = 1
      ctx.setLineDash([4, 10])
      ctx.lineDashOffset = -(now * 0.02)
      ctx.beginPath()
      ctx.moveTo(x + 10, top + 10)
      for (let i = 1; i <= steps; i++) {
        const t = i / steps
        const y = top + 10 + (span - 10) * t
        const wobble = Math.sin(t * Math.PI * 3 + now * 0.0009 + 0.8) * 5
        ctx.lineTo(x + 10 + wobble, y)
      }
      ctx.stroke()
      ctx.restore()

      // Traveling spark
      const p = ((now - start) * 0.00011) % 1
      const sy = top + span * p
      const sx = x + Math.sin(p * Math.PI * 3 + now * 0.0009) * 7
      const tail = 0.08
      for (let j = 0; j < 8; j++) {
        const tp = p - (j / 8) * tail
        if (tp < 0) continue
        const ty = top + span * tp
        const tx = x + Math.sin(tp * Math.PI * 3 + now * 0.0009) * 7
        ctx.save()
        ctx.globalAlpha = (1 - j / 8) * 0.35
        ctx.fillStyle = '#F3B7C8'
        ctx.beginPath()
        ctx.arc(tx, ty, 4 - j * 0.35, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
      ctx.save()
      ctx.fillStyle = '#FFFFFF'
      ctx.shadowColor = '#FF9FBA'
      ctx.shadowBlur = 22
      ctx.beginPath()
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#C81E4C'
      ctx.shadowBlur = 0
      ctx.beginPath()
      ctx.arc(sx, sy, 2.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // Floating hearts
      hearts.forEach((heart) => {
        heart.t += heart.speed
        if (heart.t > 1) heart.t = 0
        const hy = bottom - heart.t * (span + 50)
        const hx = x + 26 + Math.sin(heart.t * Math.PI * 4 + heart.phase) * heart.drift * 0.35
        const fade = Math.min(1, heart.t * 5) * Math.min(1, (1 - heart.t) * 2.2)
        ctx.save()
        ctx.globalAlpha = heart.alpha * fade
        ctx.fillStyle = '#E7A9BA'
        ctx.font = `${heart.size}px Georgia, serif`
        ctx.fillText('♥', hx, hy)
        ctx.restore()
      })

      raf = window.requestAnimationFrame(draw)
    }

    raf = window.requestAnimationFrame(draw)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement)
    window.addEventListener('resize', resize)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      if (ro) ro.disconnect()
    }
  }, [count])

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-0 h-full w-full" aria-hidden="true" />
}

const JOURNEY_FLOATERS = {
  left: [
    { icon: '♥', top: '6%', left: '18%', size: 28, color: '#E7A9BA', dur: 4.8, delay: 0, dx: 8, dy: 18, rot: 12 },
    { icon: '❀', top: '16%', left: '58%', size: 34, color: '#E8C3A0', dur: 6.2, delay: 0.4, dx: -10, dy: 22, rot: -18 },
    { icon: '✦', top: '28%', left: '28%', size: 18, color: '#E7C27A', dur: 3.8, delay: 0.9, dx: 6, dy: -14, rot: 20 },
    { icon: '❤', top: '40%', left: '62%', size: 22, color: '#D97A93', dur: 5.4, delay: 0.2, dx: -8, dy: 16, rot: -10 },
    { icon: '❁', top: '52%', left: '14%', size: 38, color: '#F0C9D6', dur: 7.2, delay: 1.1, dx: 12, dy: 20, rot: 25 },
    { icon: '♥', top: '64%', left: '52%', size: 20, color: '#C81E4C', dur: 4.2, delay: 0.6, dx: -6, dy: -18, rot: -14 },
    { icon: '✿', top: '76%', left: '26%', size: 30, color: '#EBC2A8', dur: 6.6, delay: 1.5, dx: 10, dy: 14, rot: 16 },
    { icon: '♥', top: '86%', left: '60%', size: 26, color: '#EEB7C8', dur: 5.1, delay: 0.3, dx: -7, dy: -20, rot: -20 },
  ],
  right: [
    { icon: '❀', top: '8%', right: '22%', size: 32, color: '#F0C9D6', dur: 6.5, delay: 0.2, dx: -10, dy: 20, rot: 18 },
    { icon: '♥', top: '20%', right: '58%', size: 24, color: '#D97A93', dur: 4.6, delay: 0.8, dx: 8, dy: -16, rot: -12 },
    { icon: '✦', top: '32%', right: '18%', size: 20, color: '#E7C27A', dur: 3.9, delay: 1.2, dx: -6, dy: 14, rot: 24 },
    { icon: '✿', top: '44%', right: '52%', size: 36, color: '#EBC2A8', dur: 7.4, delay: 0.1, dx: 10, dy: 18, rot: -22 },
    { icon: '♥', top: '56%', right: '16%', size: 30, color: '#E7A9BA', dur: 5.2, delay: 0.7, dx: -9, dy: -15, rot: 14 },
    { icon: '❁', top: '68%', right: '56%', size: 26, color: '#F2D4DD', dur: 6.0, delay: 1.4, dx: 7, dy: 20, rot: -16 },
    { icon: '❤', top: '80%', right: '24%', size: 22, color: '#C81E4C', dur: 4.4, delay: 0.5, dx: -8, dy: -14, rot: 10 },
    { icon: '✦', top: '90%', right: '50%', size: 16, color: '#F0D08A', dur: 3.6, delay: 1.0, dx: 5, dy: -12, rot: -18 },
  ],
}

function JourneyFloaters({ side }) {
  const items = JOURNEY_FLOATERS[side] || []
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <motion.div
        className={`absolute ${side === 'left' ? 'left-[18%]' : 'right-[18%]'} top-[34%] h-40 w-40 rounded-full ${side === 'left' ? 'bg-[#FBE3EA]/70' : 'bg-[#FFF0D8]/70'} blur-3xl`}
        animate={{ scale: [1, 1.2, 1], y: [0, -18, 0], x: [0, side === 'left' ? 10 : -10, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className={`absolute ${side === 'left' ? 'left-[35%]' : 'right-[35%]'} top-[68%] h-28 w-28 rounded-full ${side === 'left' ? 'bg-[#FFF0D8]/70' : 'bg-[#FBE3EA]/70'} blur-3xl`}
        animate={{ scale: [1, 1.25, 1], y: [0, 14, 0], x: [0, side === 'left' ? -8 : 8, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
      />
      {items.map((item, i) => (
        <motion.span
          key={`${side}-${i}`}
          className="absolute select-none"
          style={{
            top: item.top,
            left: item.left,
            right: item.right,
            fontSize: item.size,
            color: item.color,
            filter: 'drop-shadow(0 8px 14px rgba(166,23,49,0.12))',
          }}
          animate={{
            y: [0, -item.dy, 0, item.dy * 0.45, 0],
            x: [0, item.dx, 0, -item.dx * 0.6, 0],
            rotate: [0, item.rot, 0, -item.rot * 0.7, 0],
            scale: [1, 1.08, 1, 0.96, 1],
            opacity: [0.55, 0.95, 0.7, 0.9, 0.55],
          }}
          transition={{
            duration: item.dur,
            delay: item.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          {item.icon}
        </motion.span>
      ))}
    </div>
  )
}

function JourneyScene({ milestones }) {
  const journeyItems = [
    { date: '', title: 'Where it began', note: 'One little moment at a time — and everything changed.', icon: '❀', accent: 'start' },
    ...milestones.map((m) => ({ ...m, icon: '♥', accent: 'middle' })),
    { date: '', title: 'Still choosing you', note: 'Every day, always — this is just the beginning.', icon: '∞', accent: 'end' },
  ]
  const [visibleCount, setVisibleCount] = useState(1)

  useEffect(() => {
    if (visibleCount >= journeyItems.length) return undefined
    const timer = window.setTimeout(() => {
      setVisibleCount((count) => Math.min(count + 1, journeyItems.length))
    }, 1400)
    return () => window.clearTimeout(timer)
  }, [visibleCount, journeyItems.length])

  const visibleItems = journeyItems.slice(0, visibleCount)

  return (
    <div className="mx-auto w-full max-w-6xl px-1 text-center">
      <SceneEyebrow>Our story</SceneEyebrow>
      <SceneTitle>Our journey together</SceneTitle>
      <motion.p variants={CHILD_VARIANTS} className="mt-2 text-sm text-[#8A6A72]">
        Every step brought me closer to you.
      </motion.p>

      <div className="relative mt-8 grid items-stretch gap-4 lg:grid-cols-[1fr_minmax(0,42rem)_1fr] lg:gap-2">
        <div className="relative hidden min-h-[420px] overflow-visible lg:block">
          <JourneyFloaters side="left" />
        </div>

        <motion.div
          variants={CHILD_VARIANTS}
          className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-[2rem] border-2 border-[#E7B8C8] bg-gradient-to-b from-white/95 via-[#FFF9FA]/95 to-[#FFF4F6]/95 px-4 py-6 shadow-[0_28px_70px_-28px_rgba(166,23,49,0.45),0_0_0_1px_rgba(255,255,255,0.8)] backdrop-blur-sm sm:px-8 sm:py-7"
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#F2C7D4] via-[#D96A86] to-[#F2C7D4]" aria-hidden="true" />
          <div className="pointer-events-none absolute -left-10 top-10 h-28 w-28 rounded-full bg-[#FBE3EA]/80 blur-2xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-10 bottom-10 h-32 w-32 rounded-full bg-[#FCEFD8]/80 blur-2xl" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-0 rounded-[2rem] ring-1 ring-inset ring-white/70" aria-hidden="true" />

          <div className="relative mb-5 flex items-center justify-center gap-3">
            <span className="h-px w-10 bg-gradient-to-r from-transparent to-[#E7B8C8]" />
            <span className="rounded-full border border-[#F0D8DF] bg-[#FFF7F9] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#B35A72]">
              our timeline
            </span>
            <span className="h-px w-10 bg-gradient-to-l from-transparent to-[#E7B8C8]" />
          </div>

          <div className="relative mx-auto max-w-xl pl-8 text-left sm:pl-12">
            <JourneyPathCanvas count={Math.max(visibleItems.length, 1)} />

            {visibleItems.map((item, i) => {
              const isFirst = i === 0
              const isLast = i === journeyItems.length - 1
              return (
                <motion.div
                  key={`${item.title}-${i}`}
                  layout="position"
                  initial={{ opacity: 0, y: 42, scale: 0.96, filter: 'blur(10px)' }}
                  animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                  transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
                  className="relative pb-6 last:pb-1"
                >
                  <motion.span
                    className={`absolute -left-8 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border-4 border-[#FAF7F5] shadow-[0_8px_18px_-8px_rgba(200,30,76,0.9)] sm:-left-12 sm:h-8 sm:w-8 ${
                      isLast ? 'bg-gradient-to-br from-[#F0A6BE] to-[#C81E4C]' : 'bg-gradient-to-br from-[#E04A72] to-[#B81842]'
                    }`}
                    aria-hidden="true"
                    animate={{ scale: [1, 1.18, 1], boxShadow: ['0 8px 18px -8px rgba(200,30,76,0.7)', '0 0 0 6px rgba(231,169,186,0.22)', '0 8px 18px -8px rgba(200,30,76,0.7)'] }}
                    transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.2, ease: 'easeInOut' }}
                  >
                    <span className="text-[10px] leading-none text-white/95">{isFirst ? '❀' : isLast ? '∞' : '♥'}</span>
                  </motion.span>

                  <motion.div
                    whileHover={{ y: -4, scale: 1.01 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                    className={`relative overflow-hidden rounded-2xl border px-5 py-4 shadow-[0_14px_32px_-18px_rgba(166,23,49,0.35)] sm:px-6 ${
                      isFirst || isLast
                        ? 'border-[#E3B7C6] bg-gradient-to-br from-[#FFF9FB] to-[#FFF1F5]'
                        : 'border-[#EBCFD7] bg-gradient-to-br from-white to-[#FFF8FA]'
                    }`}
                  >
                    <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#FBECEF] blur-2xl" aria-hidden="true" />
                    <div className="pointer-events-none absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-[#E7A9BA] to-transparent" aria-hidden="true" />
                    <div className="relative flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#FBE8ED] px-2 text-[11px] font-semibold text-[#C81E4C] ring-1 ring-[#F2CCD6]">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {item.date ? (
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B35A72]">{item.date}</p>
                      ) : (
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B35A72]">
                          {isFirst ? 'The beginning' : 'Always & forever'}
                        </p>
                      )}
                    </div>
                    <h3 className="relative mt-2 font-serif text-xl font-semibold text-[#5A2D3A] sm:text-2xl">{item.title}</h3>
                    {item.note && <p className="relative mt-1.5 text-sm leading-6 text-[#7A666B]">{item.note}</p>}
                    <div className="pointer-events-none absolute bottom-3 right-4 text-lg text-[#E7C3CE]" aria-hidden="true">{item.icon}</div>
                  </motion.div>
                </motion.div>
              )
            })}
          </div>
        </motion.div>

        <div className="relative hidden min-h-[420px] overflow-visible lg:block">
          <JourneyFloaters side="right" />
        </div>
      </div>
    </div>
  )
}

function ThenNowScene({ beforeSrc, afterSrc }) {
  return (
    <div className="mx-auto w-full max-w-2xl">
      <SceneEyebrow>Look how far we&apos;ve come</SceneEyebrow>
      <SceneTitle>Then &amp; now</SceneTitle>
      <motion.div variants={CHILD_VARIANTS} className="mt-7">
        <BeforeAfter beforeSrc={beforeSrc} afterSrc={afterSrc} />
      </motion.div>
      <motion.p variants={CHILD_VARIANTS} className="mt-4 text-center text-sm text-[#8A6A72]">
        Drag the handle to travel through time.
      </motion.p>
    </div>
  )
}

function MemoriesScene({ memories, onOpen, activePhoto }) {
  const tilts = [-5, 4, -3.5, 5, -4, 3, -2.5, 4.5]
  const isMobile = useIsMobile()
  const [deckState, setDeckState] = useState(() => ({ len: memories.length, deck: memories.map((_, i) => i) }))
  const dragMoved = useRef(false)

  const deck = deckState.len === memories.length ? deckState.deck : memories.map((_, i) => i)
  const setDeck = (updater) => {
    setDeckState((s) => {
      const base = s.len === memories.length ? s.deck : memories.map((_, i) => i)
      const next = typeof updater === 'function' ? updater(base) : updater
      return { len: memories.length, deck: next }
    })
  }

  const bringToBack = () => {
    setDeck((d) => (d.length > 1 ? [...d.slice(1), d[0]] : d))
  }

  const handleDragEnd = (_, info) => {
    const swipedRight = info.offset.x > 90 || info.velocity.x > 700
    const swipedLeft = info.offset.x < -90 || info.velocity.x < -700
    if (swipedRight || swipedLeft) bringToBack()
    window.setTimeout(() => { dragMoved.current = false }, 0)
  }

  return (
    <div className="mx-auto w-full max-w-4xl text-center">
      <SceneEyebrow>Little snapshots of us</SceneEyebrow>
      <SceneTitle>Our memories</SceneTitle>
      <motion.p variants={CHILD_VARIANTS} className="mt-2 text-sm text-[#8A6A72]">
        Tiny moments, forever close to my heart.
      </motion.p>

      {isMobile ? (
        <div className="mx-auto mt-8 w-full max-w-[320px] px-2">
          <div className="relative mx-auto h-[430px] w-full select-none">
            {deck
              .map((photoIndex, stackPos) => ({ photoIndex, stackPos }))
              .reverse()
              .map(({ photoIndex, stackPos }) => {
                const memo = memories[photoIndex]
                const isTop = stackPos === 0
                const isActive = activePhoto === photoIndex
                const tilt = tilts[photoIndex % tilts.length]
                const depth = Math.min(stackPos, 4)
                return (
                  <motion.div
                    key={memo.url + photoIndex}
                    className="absolute inset-x-0 top-0 mx-auto w-full cursor-grab active:cursor-grabbing"
                    style={{ zIndex: memories.length - stackPos, transformOrigin: 'bottom center' }}
                    initial={false}
                    animate={{
                      x: depth * 6,
                      y: depth * 10,
                      scale: 1 - depth * 0.045,
                      rotate: isTop ? tilt * 0.35 : tilt + depth * 1.5,
                      opacity: stackPos > 3 ? 0 : 1 - depth * 0.08,
                    }}
                    transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                    drag={isTop && activePhoto === null ? 'x' : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.85}
                    onDragStart={() => { dragMoved.current = true }}
                    onDragEnd={handleDragEnd}
                    onClick={() => { if (!dragMoved.current && isTop) onOpen(photoIndex) }}
                  >
                    <div className="rounded-sm bg-white p-2.5 pb-5 shadow-[0_18px_38px_-14px_rgba(40,20,25,0.5)] ring-1 ring-[#EFE6E8]">
                      <div className="relative aspect-[4/5] overflow-hidden bg-[#F7F1F2]">
                        <motion.img
                          layoutId={`anniv-memory-${photoIndex}`}
                          src={memo.src}
                          alt={memo.filename || `Memory ${photoIndex + 1}`}
                          className="pointer-events-none h-full w-full object-cover"
                          style={{ opacity: isActive ? 0 : 1 }}
                          draggable={false}
                        />
                        {isTop && (
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/30 to-transparent px-3 pb-3 pt-10">
                            <p className="text-center text-[11px] font-medium tracking-wide text-white/95">Swipe to see next →</p>
                          </div>
                        )}
                      </div>
                      <div className="mt-3 flex items-center justify-center gap-2">
                        <span className="h-px w-5 bg-[#EBCFD7]" aria-hidden="true" />
                        <span className="font-serif text-[13px] italic text-[#8A6A72]">memory {photoIndex + 1}</span>
                        <span className="h-px w-5 bg-[#EBCFD7]" aria-hidden="true" />
                      </div>
                      <span className="pointer-events-none absolute -top-2 left-1/2 h-5 w-12 -translate-x-1/2 rotate-[-2deg] rounded-[2px] bg-[#FFF3D8]/80 shadow-[0_1px_2px_rgba(0,0,0,0.08)]" aria-hidden="true" />
                    </div>
                  </motion.div>
                )
              })}
          </div>
          <div className="mt-4 flex items-center justify-center gap-2">
            {deck.map((photoIndex, i) => (
              <span
                key={photoIndex}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === 0 ? 'w-5 bg-[#C81E4C]' : 'w-1.5 bg-[#E7C9D0]'}`}
              />
            ))}
          </div>
          <p className="mt-3 text-xs text-[#B5A9AB]">Swipe right/left for next photo, tap to open</p>
        </div>
      ) : (
        <>
          <div className="mx-auto mt-8 grid max-w-5xl grid-cols-3 justify-items-center gap-2 px-1 sm:gap-6 lg:gap-8">
            {memories.map((memo, i) => {
              const tilt = tilts[i % tilts.length]
              const isActive = activePhoto === i
              return (
                <motion.button
                  key={memo.url + i}
                  type="button"
                  variants={CHILD_VARIANTS}
                  whileHover={{ scale: 1.06, rotate: 0, y: -8, zIndex: 30 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onOpen(i)}
                  className="group relative w-full max-w-[220px] rounded-sm bg-white p-1.5 pb-3 shadow-[0_14px_30px_-12px_rgba(40,20,25,0.45)] ring-1 ring-[#EFE6E8] transition-shadow duration-300 hover:shadow-[0_24px_45px_-16px_rgba(166,23,49,0.35)] sm:p-2.5 sm:pb-5"
                  style={{ rotate: `${tilt}deg` }}
                  aria-label={`Open memory ${i + 1}`}
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-[#F7F1F2]">
                    <motion.img
                      layoutId={`anniv-memory-${i}`}
                      src={memo.src}
                      alt={memo.filename || `Memory ${i + 1}`}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                      style={{ opacity: isActive ? 0 : 1 }}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-white/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  </div>

                  <div className="mt-3 flex items-center justify-center gap-2">
                    <span className="h-px w-5 bg-[#EBCFD7]" aria-hidden="true" />
                    <span className="font-serif text-[13px] italic text-[#8A6A72]">memory {i + 1}</span>
                    <span className="h-px w-5 bg-[#EBCFD7]" aria-hidden="true" />
                  </div>

                  <span className="pointer-events-none absolute -top-2 left-1/2 h-5 w-12 -translate-x-1/2 rotate-[-2deg] rounded-[2px] bg-[#FFF3D8]/80 shadow-[0_1px_2px_rgba(0,0,0,0.08)]" aria-hidden="true" />
                </motion.button>
              )
            })}
          </div>
          <motion.p variants={CHILD_VARIANTS} className="mt-7 text-xs text-[#B5A9AB]">Tap a photo to see it up close</motion.p>
        </>
      )}
    </div>
  )
}

const REASON_BLOOMS = [
  { icon: '♥', left: '6%', top: '10%', size: 22, color: '#E7A9BA', x: 8, y: -14, rotate: 12, dur: 3.8, delay: 0 },
  { icon: '❀', left: '18%', top: '66%', size: 28, color: '#F0C9D6', x: -6, y: 12, rotate: -18, dur: 5.2, delay: 0.3 },
  { icon: '♡', right: '10%', top: '16%', size: 26, color: '#D98AA0', x: 7, y: 16, rotate: 22, dur: 4.4, delay: 0.6 },
  { icon: '✿', right: '18%', top: '72%', size: 24, color: '#F4D6BF', x: -9, y: -12, rotate: -14, dur: 5.8, delay: 0.15 },
  { icon: '♥', left: '42%', top: '2%', size: 15, color: '#C81E4C', x: 5, y: 10, rotate: -10, dur: 3.2, delay: 0.9 },
  { icon: '✦', right: '40%', bottom: '4%', size: 14, color: '#E7C27A', x: -6, y: -10, rotate: 18, dur: 4.8, delay: 0.45 },
]

function ReasonBloomBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-visible" aria-hidden="true">
      <motion.div
        className="absolute left-1/2 top-1/2 h-24 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-[#FBE3EA]/70 via-[#FFF3D8]/60 to-[#FBE3EA]/70 blur-2xl"
        animate={{ scale: [1, 1.18, 1], opacity: [0.55, 0.9, 0.55] }}
        transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut' }}
      />
      {REASON_BLOOMS.map((bloom, i) => (
        <motion.span
          key={`${bloom.icon}-${i}`}
          className="absolute select-none"
          style={{
            left: bloom.left,
            right: bloom.right,
            top: bloom.top,
            bottom: bloom.bottom,
            fontSize: bloom.size,
            color: bloom.color,
            filter: 'drop-shadow(0 6px 10px rgba(166,23,49,0.10))',
          }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{
            x: [0, bloom.x, 0, -bloom.x * 0.6, 0],
            y: [0, -bloom.y, 0, bloom.y * 0.5, 0],
            rotate: [0, bloom.rotate, 0, -bloom.rotate * 0.7, 0],
            scale: [0.9, 1.08, 0.96, 1.04, 0.9],
            opacity: [0.35, 0.85, 0.5, 0.75, 0.35],
          }}
          transition={{ duration: bloom.dur, delay: bloom.delay, repeat: Infinity, ease: 'easeInOut' }}
        >
          {bloom.icon}
        </motion.span>
      ))}
    </div>
  )
}

function ReasonsScene({ reasons }) {
  const [revealed, setRevealed] = useState(() => reasons.map(() => false))
  const [bursting, setBursting] = useState(() => reasons.map(() => false))

  const popHeart = (i) => {
    if (revealed[i] || bursting[i]) return
    playClick()
    setBursting((prev) => prev.map((v, idx) => (idx === i ? true : v)))
    window.setTimeout(() => {
      setRevealed((prev) => prev.map((v, idx) => (idx === i ? true : v)))
      setBursting((prev) => prev.map((v, idx) => (idx === i ? false : v)))
    }, 900)
  }

  return (
    <div className="mx-auto w-full max-w-3xl text-center">
      <SceneEyebrow>Straight from my heart</SceneEyebrow>
      <SceneTitle>{reasons.length} reasons I still choose you</SceneTitle>
      <motion.p variants={CHILD_VARIANTS} className="mt-2 text-sm text-[#8A6A72]">
        Tap each heart to reveal a reason.
      </motion.p>

      <div className="mt-5 grid grid-cols-2 gap-2 text-left sm:gap-4">
        {reasons.map((reason, i) => {
          const isOpen = revealed[i]
          const isBursting = bursting[i]
          const isLastOdd = reasons.length % 2 === 1 && i === reasons.length - 1
          const pieces = Array.from({ length: 14 }).map((_, p) => {
            const angle = (p / 14) * Math.PI * 2
            const dist = 42 + (p % 4) * 12
            return {
              id: p,
              x: Math.cos(angle) * dist,
              y: Math.sin(angle) * dist - 10,
              rotate: (p % 2 === 0 ? 1 : -1) * (90 + p * 18),
              size: 10 + (p % 3) * 4,
            }
          })

          return (
            <motion.div
              key={i}
              variants={CHILD_VARIANTS}
              className={`relative min-h-[92px] overflow-visible px-1 py-2 sm:min-h-[112px] sm:px-2 sm:py-3 ${isLastOdd ? 'col-span-2 justify-self-center w-full max-w-[18rem] sm:max-w-[22rem]' : ''}`}
            >
              <div className="relative flex min-h-[74px] items-center justify-center sm:min-h-[90px]">
                <AnimatePresence mode="wait">
                  {!isOpen ? (
                    <motion.button
                      key="heart"
                      type="button"
                      onClick={() => popHeart(i)}
                      className="relative flex flex-col items-center justify-center gap-2 outline-none"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.7 }}
                      whileTap={{ scale: 0.96 }}
                      aria-label={`Reveal reason ${i + 1}`}
                    >
                      <motion.div
                        className="relative flex h-16 w-16 items-center justify-center sm:h-20 sm:w-20"
                        animate={isBursting ? { scale: [1, 1.25, 0.85], rotate: [0, -8, 8, 0] } : { scale: [1, 1.12, 1], y: [0, -4, 0] }}
                        transition={isBursting ? { duration: 0.35 } : { duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: i * 0.12 }}
                      >
                        <motion.span
                          className="absolute text-[#E25574] drop-shadow-[0_12px_22px_rgba(200,30,76,0.28)]"
                          animate={isBursting ? { opacity: [1, 1, 0], filter: ['blur(0px)', 'blur(0px)', 'blur(2px)'] } : { opacity: 1 }}
                          transition={{ duration: 0.45 }}
                        >
                          <HeartIcon className="h-16 w-16 sm:h-20 sm:w-20" />
                        </motion.span>
                        {isBursting && (
                          <>
                            <motion.span className="absolute left-[14px] top-3 text-[#D94A6A]" initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: -18, y: 16, opacity: 0, rotate: -35 }} transition={{ duration: 0.75, ease: 'easeOut' }}><HeartIcon className="h-8 w-8" /></motion.span>
                            <motion.span className="absolute right-[14px] top-3 text-[#F06A8A]" initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: 18, y: 18, opacity: 0, rotate: 35 }} transition={{ duration: 0.75, ease: 'easeOut' }}><HeartIcon className="h-8 w-8" /></motion.span>
                          </>
                        )}
                      </motion.div>

                      {isBursting && (
                        <div className="pointer-events-none absolute left-1/2 top-8 z-20">
                          {pieces.map((p) => (
                            <motion.span
                              key={p.id}
                              className="absolute text-[#E46A86]"
                              style={{ width: p.size, height: p.size }}
                              initial={{ x: 0, y: 0, opacity: 1, scale: 0.8, rotate: 0 }}
                              animate={{ x: p.x, y: p.y, opacity: 0, scale: 0.35, rotate: p.rotate }}
                              transition={{ duration: 0.85, ease: 'easeOut' }}
                            >
                              <HeartIcon className="h-full w-full" />
                            </motion.span>
                          ))}
                        </div>
                      )}

                      <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C27A8A]">
                        {isBursting ? '...' : `Tap reason ${i + 1}`}
                      </span>
                    </motion.button>
                  ) : (
                    <motion.div
                      key="reason"
                      initial={{ opacity: 0, y: 18, scale: 0.96, filter: 'blur(8px)' }}
                      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      className="relative w-full text-center"
                    >
                      <ReasonBloomBackdrop />

                      <div className="relative z-10">
                        <div className="flex items-center justify-center gap-3">
                          <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#E7B8C8]" aria-hidden="true" />
                          <span className="bg-gradient-to-r from-[#B35A72] via-[#D97A8A] to-[#A61731] bg-clip-text text-[11px] font-medium uppercase tracking-[0.28em] text-transparent">
                            reason {i + 1}
                          </span>
                          <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#E7B8C8]" aria-hidden="true" />
                        </div>

                        <p className="mx-auto mt-2 max-w-md bg-gradient-to-r from-[#8E1C3A] via-[#C55273] to-[#A61731] bg-clip-text font-serif text-base font-normal italic leading-6 tracking-[0.01em] text-transparent sm:text-lg sm:leading-7">
                          <span className="mr-1.5 text-[#D98AA0]" aria-hidden="true">♥</span>
                          {reason}
                          <span className="ml-1 text-[#D98AA0]" aria-hidden="true">♥</span>
                        </p>

                        <motion.div
                          className="mt-2 flex justify-center text-[#E7A9BA]"
                          aria-hidden="true"
                          animate={{ scale: [1, 1.18, 1], y: [0, -2, 0], opacity: [0.6, 1, 0.6] }}
                          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                        >
                          <HeartIcon className="h-4 w-4" />
                        </motion.div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

const PROMISE_GRADIENTS = [
  'linear-gradient(135deg, #FFF8FB 0%, #FFE6EF 55%, #FBDCE7 100%)',
  'linear-gradient(135deg, #FFFBF4 0%, #FFF0DA 55%, #FBE4CF 100%)',
  'linear-gradient(135deg, #FFF7FB 0%, #FBE6F4 55%, #F6DCEB 100%)',
  'linear-gradient(135deg, #FCF7FF 0%, #F3E6FA 55%, #FBE2EE 100%)',
  'linear-gradient(135deg, #FFF8F2 0%, #FFEADD 55%, #FFDEE6 100%)',
]

function PromisesScene({ promises }) {
  return (
    <div className="relative mx-auto w-full max-w-2xl text-center">
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <motion.div
          className="absolute left-[12%] top-[18%] h-40 w-40 rounded-full bg-[#FBE3EA]/70 blur-3xl"
          animate={{ scale: [1, 1.25, 1], x: [0, 18, 0], opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute bottom-[12%] right-[10%] h-44 w-44 rounded-full bg-[#FFF0D8]/70 blur-3xl"
          animate={{ scale: [1, 1.2, 1], y: [0, -16, 0], opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
        />
      </div>

      <div className="relative z-10">
        <SceneEyebrow>Forever &amp; always</SceneEyebrow>
        <div className="mt-2 flex items-center justify-center gap-4">
          <SceneTitle>My promises to you</SceneTitle>
          <motion.span variants={CHILD_VARIANTS} className="inline-flex" aria-hidden="true">
            <motion.span
              className="bg-gradient-to-br from-[#C81E4C] via-[#E36A88] to-[#F0A6BE] bg-clip-text font-serif text-4xl text-transparent drop-shadow-[0_0_14px_rgba(231,169,186,0.7)]"
              animate={{ scale: [1, 1.2, 1], rotate: [0, 12, -12, 0] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
            >
              ∞
            </motion.span>
          </motion.span>
        </div>

        <div className="mt-7 grid gap-3 text-left sm:grid-cols-2">
        {promises.map((promise, i) => (
          <motion.div
            key={i}
            variants={CHILD_VARIANTS}
            whileHover={{ y: -6, scale: 1.02 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="group relative flex items-start gap-3 overflow-hidden rounded-2xl border border-white/80 px-5 py-5 shadow-[0_16px_36px_-20px_rgba(166,23,49,0.5)] ring-1 ring-[#F0D8DF]/70 transition-shadow duration-300 hover:shadow-[0_24px_48px_-20px_rgba(166,23,49,0.55)] animate-gradient-x"
            style={{
              backgroundImage: PROMISE_GRADIENTS[i % PROMISE_GRADIENTS.length],
              backgroundSize: '180% 180%',
            }}
          >
            <motion.span
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: 'linear-gradient(120deg, transparent 25%, rgba(255,255,255,0.7) 50%, transparent 75%)',
                backgroundSize: '220% 100%',
              }}
              animate={{ backgroundPosition: ['200% 0', '-200% 0'] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'linear', delay: i * 0.55 }}
              aria-hidden="true"
            />
            <motion.span
              className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-[#F6B9CC]/45 blur-2xl"
              animate={{ scale: [1, 1.35, 1], opacity: [0.45, 0.9, 0.45] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
              aria-hidden="true"
            />
            <motion.span
              className="relative z-10 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#C81E4C] to-[#E36A88] text-sm text-white shadow-[0_8px_18px_-8px_rgba(200,30,76,0.9)]"
              animate={{ scale: [1, 1.12, 1], rotate: [0, -10, 10, 0] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: i * 0.25 }}
              aria-hidden="true"
            >
              ♥
            </motion.span>
            <div className="relative z-10 min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B35A72]">
                Promise {String(i + 1).padStart(2, '0')}
              </span>
              <p className="mt-1 font-serif text-lg italic leading-7 text-[#4A2F38]">{promise}</p>
            </div>
          </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}

function NoteScene({ note, coupleName }) {
  return (
    <div className="relative mx-auto w-full max-w-2xl text-center">
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <motion.div
          className="absolute -left-6 top-[14%] h-44 w-44 rounded-full bg-[#FBE3EA]/75 blur-3xl"
          animate={{ scale: [1, 1.25, 1], x: [0, 16, 0], opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -right-6 bottom-[10%] h-48 w-48 rounded-full bg-[#FFF0D8]/75 blur-3xl"
          animate={{ scale: [1, 1.2, 1], y: [0, -18, 0], opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
        />
      </div>

      <div className="relative z-10">
        <SceneEyebrow>A letter for you</SceneEyebrow>
        <SceneTitle>A little love note</SceneTitle>
        <motion.div
          variants={CHILD_VARIANTS}
          whileHover={{ y: -5, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 240, damping: 20 }}
          className="relative mt-7 overflow-hidden rounded-3xl border border-white/80 p-7 text-left shadow-[0_25px_60px_-25px_rgba(120,50,70,0.5)] ring-1 ring-[#F0D8DF]/80 animate-gradient-x"
          style={{
            backgroundImage: 'linear-gradient(135deg, #FFF9FB 0%, #FFE7EF 50%, #FDE4EA 100%)',
            backgroundSize: '180% 180%',
          }}
        >
          <motion.span
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: 'linear-gradient(120deg, transparent 25%, rgba(255,255,255,0.7) 50%, transparent 75%)',
              backgroundSize: '220% 100%',
            }}
            animate={{ backgroundPosition: ['200% 0', '-200% 0'] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
          />
          <motion.span
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{ backgroundImage: 'repeating-linear-gradient(180deg, transparent 0, transparent 31px, #7A3E52 32px)' }}
            animate={{ y: [0, 0, 6, 6] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden="true"
          />
          <motion.span
            className="pointer-events-none absolute left-4 top-3 text-lg text-[#C81E4C]/35"
            animate={{ rotate: [0, 12, -12, 0], scale: [1, 1.18, 1] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden="true"
          >
            ❦
          </motion.span>
          <motion.span
            className="pointer-events-none absolute bottom-3 right-4 text-lg text-[#C81E4C]/35"
            animate={{ rotate: [0, -12, 12, 0], scale: [1, 1.18, 1] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
            aria-hidden="true"
          >
            ❦
          </motion.span>

          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F0D8DF] bg-white/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#B35A72] shadow-sm backdrop-blur-sm">
              <span aria-hidden="true">♥</span> Just for you
            </span>
            <p className="mt-5 whitespace-pre-wrap font-serif text-xl italic leading-8 text-[#4A2F38] sm:text-2xl sm:leading-10">{note}</p>
            {coupleName && (
              <p className="mt-6 flex items-center justify-end gap-2 text-right font-serif text-lg italic text-[#A03A58]">
                <motion.span
                  className="text-[#E36A88]"
                  animate={{ scale: [1, 1.2, 1], rotate: [0, -10, 10, 0] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                  aria-hidden="true"
                >
                  ♥
                </motion.span>
                Always yours, {coupleName}
              </p>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function VoiceScene({ isPlaying, onToggle, duration }) {
  return (
    <div className="mx-auto w-full max-w-xl text-center">
      <SceneEyebrow>Hear my voice</SceneEyebrow>
      <SceneTitle>A voice note for you</SceneTitle>
      <motion.div
        variants={CHILD_VARIANTS}
        className="mt-7 flex items-center gap-5 rounded-3xl border border-[#ECDADD] bg-gradient-to-r from-[#FFF8FA] to-[#FFF3F5] p-6 text-left shadow-sm"
      >
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#C81E4C] text-white shadow transition hover:bg-[#B01840] active:scale-95"
          aria-label={isPlaying ? 'Pause voice note' : 'Play voice note'}
        >
          {isPlaying ? (
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="3" height="14" rx="1" /><rect x="13" y="5" width="3" height="14" rx="1" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10-6.5L8 5.5Z" /></svg>
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p className="font-serif text-xl font-semibold text-[#5A2D3A]">{isPlaying ? 'Playing your note...' : 'Press play to listen'}</p>
          <p className="mt-1 text-sm text-[#8A6A72]">{duration ? formatDuration(duration) : 'A message just for you'}</p>
          <div className="mt-3 flex h-6 items-end gap-1" aria-hidden="true">
            {[10, 18, 12, 22, 15, 9, 20, 14, 24, 11, 17, 13].map((h, i) => (
              <motion.span
                key={i}
                className="w-1 rounded-full bg-[#E7A9BA]"
                animate={isPlaying ? { height: [6, h, 8, h - 3, 6] } : { height: 6 }}
                transition={isPlaying ? { duration: 0.7 + (i % 4) * 0.2, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.3 }}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function AnniversaryVideoScene({ heading, onNext }) {
  const videoRef = useRef(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return undefined
    video.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    return () => video.pause()
  }, [])

  return (
    <div className="flex w-full flex-col items-center">
      <SceneEyebrow>One last thing</SceneEyebrow>
      <motion.div
        variants={CHILD_VARIANTS}
        className="relative mx-auto mt-6 w-fit max-w-full overflow-hidden rounded-2xl border border-white/70 bg-[#1E1E1E] shadow-[0_26px_60px_-24px_rgba(120,50,70,0.55)]"
      >
        <video
          ref={videoRef}
          className="block h-[60vh] max-h-[820px] w-auto max-w-full object-contain sm:h-[68vh] md:h-[76vh]"
          src={ANNIVERSARY_VIDEO}
          playsInline
          controls
          preload="auto"
          onEnded={onNext}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        >
          Your browser does not support video playback.
        </video>
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 via-black/20 to-transparent px-4 pb-14 pt-4 text-center">
          <motion.p
            initial={{ opacity: 0, y: -14, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ delay: 0.35, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="font-serif text-lg font-semibold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] sm:text-xl md:text-2xl"
          >
            <span className="block">Happy Anniversary</span>
            {heading !== 'Your love story' && (
              <motion.span
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="mt-1 block font-serif text-base font-bold italic tracking-wide text-[#FFE3BC] sm:mt-1.5 sm:text-lg md:text-xl"
              >
                {heading}
              </motion.span>
            )}
          </motion.p>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.6 }} className="mt-1.5 text-[9px] uppercase tracking-[0.18em] text-white/85 sm:text-[10px]">
            ✦ Here&apos;s to many more ✦
          </motion.p>
        </div>
      </motion.div>
      <motion.p variants={CHILD_VARIANTS} className="mt-4 text-center text-sm text-[#6E6365]">
        {playing ? 'This one is for you...' : 'Tap play to watch our little film'}
      </motion.p>
    </div>
  )
}

function FinaleScene({ heading, coupleName }) {
  return (
    <div className="relative mx-auto w-full max-w-xl px-2 text-center">
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <motion.div
          className="absolute -left-6 top-[16%] h-48 w-48 rounded-full bg-[#FBE3EA]/75 blur-3xl"
          animate={{ scale: [1, 1.25, 1], x: [0, 18, 0], opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute -right-6 bottom-[12%] h-52 w-52 rounded-full bg-[#FFF0D8]/75 blur-3xl"
          animate={{ scale: [1, 1.2, 1], y: [0, -18, 0], opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
        />
      </div>

      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
        {FINALE_SPARKS.map((spark, i) => (
          <motion.span
            key={i}
            className="absolute select-none text-[#D97A8A]/70"
            style={{ left: spark.left, top: spark.top, fontSize: spark.size }}
            animate={{ y: [0, -16, 0], opacity: [0.35, 1, 0.35], rotate: [0, 20, 0] }}
            transition={{ duration: spark.dur, delay: spark.delay, repeat: Infinity, ease: 'easeInOut' }}
          >
            {spark.icon}
          </motion.span>
        ))}
      </div>

      <div className="relative z-20">
        <motion.div variants={CHILD_VARIANTS} className="relative mx-auto flex h-28 w-28 items-center justify-center">
          <motion.span className="absolute h-20 w-20 rounded-full border border-[#E7A9B8]" animate={{ scale: [1, 1.9], opacity: [0.7, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }} />
          <motion.span className="absolute h-20 w-20 rounded-full border border-[#E7A9B8]" animate={{ scale: [1, 1.9], opacity: [0.7, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut', delay: 1.2 }} />
          <motion.span
            className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#FFE0E8] via-[#F9B6C8] to-[#EC8FA8] text-4xl shadow-[0_14px_40px_-10px_rgba(200,30,76,0.6)]"
            animate={{ y: [0, -9, 0], rotate: [0, -6, 6, 0], scale: [1, 1.08, 1] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            ♥
          </motion.span>
        </motion.div>

        <motion.div
          variants={CHILD_VARIANTS}
          whileHover={{ y: -5, scale: 1.01 }}
          transition={{ type: 'spring', stiffness: 240, damping: 20 }}
          className="relative mt-5 overflow-hidden rounded-3xl border border-white/80 p-7 shadow-[0_25px_60px_-25px_rgba(120,50,70,0.5)] ring-1 ring-[#F0D8DF]/80 animate-gradient-x sm:p-9"
          style={{
            backgroundImage: 'linear-gradient(135deg, #FFF9FB 0%, #FFE3EC 50%, #FBE0EA 100%)',
            backgroundSize: '180% 180%',
          }}
        >
          <motion.span
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: 'linear-gradient(120deg, transparent 25%, rgba(255,255,255,0.7) 50%, transparent 75%)',
              backgroundSize: '220% 100%',
            }}
            animate={{ backgroundPosition: ['200% 0', '-200% 0'] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
          />

          <div className="relative z-10 text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F0D8DF] bg-white/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-[#B35A72] shadow-sm backdrop-blur-sm">
              <motion.span
                animate={{ scale: [1, 1.2, 1], rotate: [0, -10, 10, 0] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                aria-hidden="true"
              >
                ♥
              </motion.span>
              Here&apos;s to us
            </span>
            <h2 className="mt-3 bg-gradient-to-r from-[#A61731] via-[#C55273] to-[#E36A88] bg-clip-text font-serif text-3xl font-bold tracking-tight text-transparent drop-shadow-[0_6px_18px_rgba(200,30,76,0.18)] sm:text-5xl">
              Many more years together
            </h2>
            <motion.div
              className="mx-auto mt-5 h-px w-16 bg-gradient-to-r from-transparent via-[#E7B8C5] to-transparent"
              animate={{ width: ['4rem', '7rem', '4rem'], opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            />
            <p className="mt-5 text-base text-[#6E6365]">
              Happy Anniversary, {heading === 'Your love story' ? 'my love' : heading}. Thank you for being you, and for being mine.
            </p>
            {coupleName && (
              <div className="mt-7 flex items-center justify-center gap-3">
                <span className="h-px w-8 bg-[#E7C9D0]" />
                <p className="flex items-center gap-2 font-serif text-xl italic text-[#1E1E1E]">
                  <motion.span
                    className="text-[#E36A88]"
                    animate={{ scale: [1, 1.2, 1], rotate: [0, -10, 10, 0] }}
                    transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                    aria-hidden="true"
                  >
                    ♥
                  </motion.span>
                  With all my love, {coupleName}
                </p>
                <span className="h-px w-8 bg-[#E7C9D0]" />
              </div>
            )}
          </div>
        </motion.div>

        <motion.div variants={CHILD_VARIANTS} className="mt-6 flex items-center justify-center gap-2">
          {[0, 1, 2].map((i) => (
            <motion.span key={i} className="text-lg text-[#C81E4C]" animate={{ y: [0, -7, 0], scale: [1, 1.25, 1] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.18, ease: 'easeInOut' }}>
              ♥
            </motion.span>
          ))}
        </motion.div>
        <motion.p variants={CHILD_VARIANTS} className="mt-4 text-[11px] uppercase tracking-[0.3em] text-[#B5A9AB]">Made with love, just for you</motion.p>
      </div>
    </div>
  )
}

function GiftReveal({ data }) {
  const voiceSrc = assetUrl(data.voiceNote?.url)
  const memories = (data.memories || []).map((m) => ({ ...m, src: assetUrl(m.url) }))
  const beforeSrc = assetUrl(data.beforePhoto?.url)
  const afterSrc = assetUrl(data.afterPhoto?.url)
  const heading = data.coupleName && data.partnerName ? `${data.coupleName} & ${data.partnerName}` : 'Your love story'

  const [isPlaying, setIsPlaying] = useState(false)
  const [activePhoto, setActivePhoto] = useState(null)
  const audioRef = useRef(null)

  const togglePlay = () => {
    playClick()
    const el = audioRef.current
    if (!el) return
    if (el.paused) {
      el.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false))
    } else {
      el.pause()
      setIsPlaying(false)
    }
  }

  const scenes = [
    { id: 'intro' },
    ...((data.milestones || []).length ? [{ id: 'journey' }] : []),
    ...(beforeSrc || afterSrc ? [{ id: 'then' }] : []),
    ...(memories.length ? [{ id: 'memories' }] : []),
    ...((data.reasons || []).length ? [{ id: 'reasons' }] : []),
    ...((data.promises || []).length ? [{ id: 'promises' }] : []),
    ...(data.loveNote ? [{ id: 'note' }] : []),
    ...(voiceSrc ? [{ id: 'voice' }] : []),
    { id: 'video' },
    { id: 'finale' },
  ]
  const sceneCount = scenes.length
  const [index, setIndex] = useState(0)

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(i + 1, sceneCount - 1))
  }, [sceneCount])
  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(i - 1, 0))
  }, [])
  const goTo = (target) => {
    if (target === index) return
    playClick()
    setIndex(target)
  }
  const replay = () => {
    playClick()
    setIndex(0)
  }

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        goNext()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        goPrev()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goNext, goPrev])

  const current = scenes[index]

  useEffect(() => {
    if (current.id !== 'intro') return undefined
    const unlock = lockBodyScroll()
    window.scrollTo(0, 0)
    const timer = window.setTimeout(() => {
      setIndex((i) => Math.min(i + 1, sceneCount - 1))
    }, 5500)
    return () => {
      window.clearTimeout(timer)
      unlock()
    }
  }, [current.id, sceneCount])
  const isLast = index === sceneCount - 1
  const nextLabel = isLast
    ? 'Watch again'
    : current.id === 'intro'
      ? 'Unwrap our story'
      : current.id === 'video'
        ? 'Finish the story'
        : 'Continue'

  const renderScene = () => {
    switch (current.id) {
      case 'intro':
        return <IntroScene data={data} />
      case 'journey':
        return <JourneyScene milestones={data.milestones || []} />
      case 'then':
        return <ThenNowScene beforeSrc={beforeSrc} afterSrc={afterSrc} />
      case 'memories':
        return <MemoriesScene memories={memories} onOpen={setActivePhoto} activePhoto={activePhoto} />
      case 'reasons':
        return <ReasonsScene reasons={data.reasons || []} />
      case 'promises':
        return <PromisesScene promises={data.promises || []} />
      case 'note':
        return <NoteScene note={data.loveNote} coupleName={data.coupleName} />
      case 'voice':
        return <VoiceScene isPlaying={isPlaying} onToggle={togglePlay} duration={data.voiceNote?.durationSeconds} />
      case 'video':
        return <AnniversaryVideoScene heading={heading} onNext={goNext} />
      case 'finale':
      default:
        return <FinaleScene heading={heading} coupleName={data.coupleName} />
    }
  }

  return (
    <div className={`relative flex w-full flex-col bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#FAF7F5] text-[#1E1E1E] ${current.id === 'intro' ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'}`}>
      <CelebrationHearts />
      <SceneDecor />

      {voiceSrc && (
        <audio
          ref={audioRef}
          src={voiceSrc}
          className="hidden"
          onEnded={() => setIsPlaying(false)}
          onPause={() => setIsPlaying(false)}
          onPlay={() => setIsPlaying(true)}
        />
      )}

      <div className="relative z-10 mx-auto flex w-full max-w-3xl items-center justify-center gap-2 px-6 pt-8">
        {scenes.map((scene, i) => (
          <button
            key={scene.id}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Go to scene ${i + 1} of ${sceneCount}`}
            aria-current={i === index ? 'step' : undefined}
            className="group py-2"
          >
            <span
              className={`block h-1.5 rounded-full transition-all duration-300 ${
                i === index
                  ? 'w-8 bg-[#C81E4C]'
                  : i < index
                    ? 'w-4 bg-[#D97A8A]'
                    : 'w-4 bg-[#E7C9D0] group-hover:bg-[#D97A8A]'
              }`}
            />
          </button>
        ))}
      </div>

      {current.id === 'intro' ? (
        <AnimatePresence mode="wait">
          <motion.div
            key="intro-full"
            className="absolute inset-0 z-[5] h-[100dvh] overflow-hidden"
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <IntroScene data={data} />
          </motion.div>
        </AnimatePresence>
      ) : (
        <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-6 sm:px-6">
          <div className={`w-full ${current.id === 'journey' ? 'max-w-5xl' : 'max-w-2xl'}`}>
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                variants={SCENE_VARIANTS[current.id] || SCENE_VARIANTS.intro}
                initial="enter"
                animate="center"
                exit="exit"
              >
                {renderScene()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      )}

      {current.id !== 'intro' && (
        <div className="sticky bottom-0 z-20 mx-auto flex w-full max-w-2xl items-center justify-between gap-4 border-t border-white/60 bg-[#FAF7F5]/85 px-6 py-4 backdrop-blur-md sm:rounded-t-2xl sm:border sm:shadow-[0_-10px_30px_-20px_rgba(120,50,70,0.4)]">
          <button
            type="button"
            onClick={goPrev}
            disabled={index === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E8DFDC] bg-white/70 px-5 py-3 text-sm font-medium text-[#6E6365] backdrop-blur-sm transition-all hover:border-[#E7B8C5] hover:text-[#A61731] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
            Back
          </button>
          <button
            type="button"
            onClick={isLast ? replay : goNext}
            className="inline-flex items-center gap-2 rounded-xl bg-[#C81E4C] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#AE1840] active:scale-[0.99]"
          >
            {nextLabel}
            {isLast ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 11a8 8 0 1 0-2.3 6.3" />
                <path d="M20 4v7h-7" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            )}
          </button>
        </div>
      )}

      <AnimatePresence>
        {activePhoto !== null && memories[activePhoto] && (
          <motion.div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[rgba(30,16,20,0.72)] p-4 backdrop-blur-md sm:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActivePhoto(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Photo preview"
          >
            <motion.div
              className="relative w-full max-w-[min(90vw,760px)] rounded-sm bg-white p-3 pb-5 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.65)] sm:p-4 sm:pb-7"
              initial={{ y: 24, scale: 0.96 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 16, scale: 0.97, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              onClick={(event) => event.stopPropagation()}
            >
              <motion.img
                layoutId={`anniv-memory-${activePhoto}`}
                src={memories[activePhoto].src}
                alt={memories[activePhoto].filename || 'Memory'}
                className="block max-h-[72vh] w-full rounded-[2px] object-contain bg-[#FAF7F7]"
              />
              <div className="mt-4 flex items-center justify-center gap-3">
                <span className="h-px w-10 bg-[#EBCFD7]" aria-hidden="true" />
                <p className="font-serif text-lg italic text-[#7A5A63]">memory {activePhoto + 1}</p>
                <span className="h-px w-10 bg-[#EBCFD7]" aria-hidden="true" />
              </div>
            </motion.div>

            <button
              type="button"
              onClick={() => setActivePhoto(null)}
              aria-label="Close photo preview"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-xl font-medium text-[#5A2D3A] shadow-lg transition hover:scale-105"
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function AnniversaryGiftView() {
  const { slug } = useParams()
  const navigate = useNavigate()

  const [code, setCode] = useState('')
  const { info, error: loadError, loaded, markSettled } = useGiftInfo('anniversary', slug, getAnniversaryGift)
  const [enteredPin, setEnteredPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [shake, setShake] = useState(false)
  const [isUnlocking, setIsUnlocking] = useState(false)
  const [revealedData, setRevealedData] = useState(null)
  const [celebrating, setCelebrating] = useState(false)
  const [unlocked, setUnlocked] = useState(false)
  const [giftOpened, setGiftOpened] = useState(false)

  const pinLength = info?.pinLength ?? 4

  const handleCodeSubmit = (event) => {
    event.preventDefault()
    playClick()
    const cleaned = code.trim().replace(/^https?:\/\/[^/]+\/anniversary\/gift\//i, '').replace(/^\/?anniversary\/gift\//i, '').replace(/[?#].*$/, '').replace(/\/+$/, '')
    if (!cleaned) return
    navigate(`/anniversary/gift/${encodeURIComponent(cleaned)}`)
  }

  const handleEnteredPinChange = (value) => {
    playTick()
    setPinError('')
    setEnteredPin(value.replace(/\D/g, '').slice(0, pinLength))
  }

  const handleUnlock = async (event) => {
    event.preventDefault()
    if (!slug) return
    setIsUnlocking(true)
    try {
      const gift = await unlockAnniversaryGift(slug, enteredPin)
      markSettled()
      playChime()
      setRevealedData(gift)
      setGiftOpened(false)
      setPinError('')
      setCelebrating(true)
    } catch (err) {
      setPinError(err.message || 'Oops! That pass is not right. Please try again.')
      setShake(true)
      window.setTimeout(() => setShake(false), 500)
    } finally {
      setIsUnlocking(false)
    }
  }

  const revealGift = useCallback(() => setUnlocked(true), [])
  const openGift = useCallback(() => setGiftOpened(true), [])
  const finishCelebration = useCallback(() => setCelebrating(false), [])

  if (!slug || (loaded && loadError && !info)) {
    return (
      <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#FAF7F5] px-6 py-16">
        <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-[#F3C9D4]/60 blur-3xl" />
        <motion.div initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="relative w-full max-w-md rounded-3xl border border-white/70 bg-white/85 p-8 text-center shadow-xl backdrop-blur-sm sm:p-10">
          <h1 className="font-serif text-3xl font-bold tracking-tight text-[#1E1E1E]">Open your anniversary gift</h1>
          <p className="mt-2.5 text-sm text-[#6E6365]">Paste the gift link or type the gift code to unwrap your surprise.</p>
          <form onSubmit={handleCodeSubmit} className="mt-7 flex flex-col gap-3">
            <input autoFocus value={code} onChange={(event) => setCode(event.target.value)} placeholder="Gift code or link" aria-label="Gift code or link" className="w-full rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-center text-base font-medium text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white" />
            {loadError && <p className="text-sm font-medium text-[#C81E4C]" role="alert">{loadError}</p>}
            <button type="submit" disabled={!code.trim()} className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#C81E4C] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#AE1840] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#E5E0DD] disabled:text-[#9E9795]">
              Open my gift <span aria-hidden="true">♥</span>
            </button>
          </form>
        </motion.div>
      </div>
    )
  }

  if (revealedData) {
    return (
      <>
        {unlocked ? (
          <div className="relative w-full">
            <AnimatePresence mode="wait" initial={false}>
              {giftOpened ? (
                <motion.div
                  key="gift-reveal"
                  className="relative w-full"
                  initial={{ opacity: 0, scale: 1.07 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                >
                  <GiftReveal data={revealedData} />
                </motion.div>
              ) : (
                <motion.div
                  key="magic-hold-gate"
                  className="relative w-full"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 1.18 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                >
                  <MagicHoldGate
                    coupleName={info?.coupleName || revealedData?.coupleName}
                    partnerName={info?.partnerName || revealedData?.partnerName}
                    onComplete={openGift}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <LockedGate
            coupleName={info?.coupleName}
            partnerName={info?.partnerName}
            hint={info?.hint}
            pinLength={pinLength}
            error={pinError}
            shake={shake}
            value={enteredPin}
            onChange={handleEnteredPinChange}
            onSubmit={handleUnlock}
            isLoading={isUnlocking}
          />
        )}
        <AnimatePresence>
          {celebrating && (
            <BirthdayTransition
              key="anniversary-unlock-transition"
              label="Preparing your anniversary surprise"
              onNavigate={revealGift}
              onComplete={finishCelebration}
            />
          )}
        </AnimatePresence>
      </>
    )
  }

  return (
    <LockedGate
      coupleName={info?.coupleName}
      partnerName={info?.partnerName}
      hint={info?.hint}
      pinLength={pinLength}
      error={pinError}
      shake={shake}
      value={enteredPin}
      onChange={handleEnteredPinChange}
      onSubmit={handleUnlock}
      isLoading={isUnlocking}
    />
  )
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { assetUrl, getApologyGift, unlockApologyGift } from '../api/apology'
import { useGiftInfo } from '../hooks/useGiftInfo'
import KeyToHeartUnlock from '../components/KeyToHeartUnlock'
import BirthdayTransition from '../components/BirthdayTransition'
import { playChime, playClick, playTick } from '../utils/sfx'

const APOLOGY_GATE_SPARKLES = [
  { icon: '✦', left: '12%', top: '18%', size: 'text-xl', dur: 4.2, delay: 0 },
  { icon: '♥', left: '88%', top: '24%', size: 'text-lg', dur: 5, delay: 0.9 },
  { icon: '✨', left: '18%', top: '76%', size: 'text-base', dur: 4.8, delay: 1.3 },
  { icon: '💌', left: '86%', top: '72%', size: 'text-xl', dur: 6, delay: 0.4 },
  { icon: '✦', left: '6%', top: '48%', size: 'text-sm', dur: 3.9, delay: 1.7 },
  { icon: '♥', left: '94%', top: '50%', size: 'text-sm', dur: 4.5, delay: 0.6 },
]

function ApologyEnvelopeIcon() {
  return (
    <motion.svg
      viewBox="0 0 80 80"
      className="relative h-[3.5rem] w-[3.5rem] drop-shadow-[0_8px_14px_rgba(140,30,60,0.25)]"
      aria-hidden="true"
      animate={{ y: [0, -4, 0], scale: [1, 1.03, 1] }}
      transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <defs>
        <linearGradient id="apology-env-body" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF3F6" />
          <stop offset="60%" stopColor="#FBE1E9" />
          <stop offset="100%" stopColor="#F4C7D5" />
        </linearGradient>
        <linearGradient id="apology-env-flap" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F9A8BF" />
          <stop offset="60%" stopColor="#E86A8A" />
          <stop offset="100%" stopColor="#C81E4C" />
        </linearGradient>
        <linearGradient id="apology-env-seal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FBE0B4" />
          <stop offset="50%" stopColor="#E8B07A" />
          <stop offset="100%" stopColor="#C81E4C" />
        </linearGradient>
        <radialGradient id="apology-env-shadow">
          <stop offset="0%" stopColor="#A61731" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#A61731" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="40" cy="67" rx="23" ry="5" fill="url(#apology-env-shadow)" />

      {/* Envelope body */}
      <rect x="13" y="24" width="54" height="38" rx="6" fill="url(#apology-env-body)" stroke="#E9AEBF" strokeWidth="1.2" />
      <path d="M14 60 L33 43 M66 60 L47 43" stroke="#E7A5B8" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />

      {/* Flap peeks gently */}
      <motion.g
        style={{ transformOrigin: '40px 25px' }}
        animate={{ y: [0, -2, 0], scaleY: [1, 0.97, 1] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <path d="M13 27 L40 48 L67 27 C66 24 63 23 60 23 L20 23 C17 23 14 24 13 27 Z" fill="url(#apology-env-flap)" />
        <path d="M14 27 L40 47 L66 27" fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
      </motion.g>

      {/* Wax heart seal */}
      <motion.g
        style={{ transformOrigin: '40px 47px' }}
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle cx="40" cy="47" r="9.5" fill="#C81E4C" fillOpacity="0.12" />
        <path
          d="M40 53 C40 53 33 48.8 33 44.6 C33 42.1 35 40.8 37 41.3 C38.5 41.7 39.5 43 40 44 C40.5 43 41.5 41.7 43 41.3 C45 40.8 47 42.1 47 44.6 C47 48.8 40 53 40 53 Z"
          fill="url(#apology-env-seal)"
          stroke="#9E1239"
          strokeWidth="0.7"
        />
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

function LockedGate({ theirName, hint, pinLength, error, shake, value, onChange, onSubmit, isLoading }) {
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

      {APOLOGY_GATE_SPARKLES.map((s, i) => (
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
              <ApologyEnvelopeIcon />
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
              A message locked for you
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
              Someone has something to say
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
              Hi <span className="font-semibold text-[#A61731]">{theirName || 'there'}</span> — enter the secret pass to open it.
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
                <span className="relative">{isLoading ? 'Opening...' : 'Open the message'}</span>
                {!isLoading && <span aria-hidden="true" className="relative">💌</span>}
              </button>
            </form>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

const MOOD_LABEL = { sorry: 'Truly sorry', miss: 'I miss you', regret: 'I messed up', care: 'I still care' }
const MOOD_EMOJI = { sorry: '🥺', miss: '💭', regret: '😔', care: '🤍' }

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

function ApologyHero() {
  const isMobile = useIsMobile()
  const src = isMobile ? '/appology/apo/heart_mobile.jpeg' : '/appology/apo/heart_lep.jpeg'
  const cols = isMobile ? 10 : 16
  const rows = isMobile ? 14 : 10
  const pieces = useMemo(() => {
    const rand = (seed) => {
      const x = Math.sin(seed * 999) * 10000
      return x - Math.floor(x)
    }
    const out = []
    const maxDist = Math.hypot(cols / 2, rows / 2)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c
        const angle = rand(i + 1) * Math.PI * 2
        const dist = 90 + rand(i + 101) * 170
        const dx = Math.cos(angle) * dist
        const dy = Math.sin(angle) * dist
        const rot = (rand(i + 201) - 0.5) * 90
        const sc = 0.72 + rand(i + 301) * 0.48
        // Smooth center-outward ripple so every tiny piece settles into place gently.
        const radial = Math.hypot(c - (cols - 1) / 2, r - (rows - 1) / 2) / maxDist
        const delay = 0.1 + radial * 0.95 + rand(i + 401) * 0.15
        out.push({ i, r, c, dx, dy, rot, sc, delay })
      }
    }
    return out
  }, [cols, rows])

  return (
    <section className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden bg-[#2a121b] px-6">
      <div className="absolute inset-0" aria-hidden="true">
        {pieces.map((p) => {
          const w = 100 / cols
          const h = 100 / rows
          const left = p.c * w
          const top = p.r * h
          const posX = cols === 1 ? 50 : (p.c / (cols - 1)) * 100
          const posY = rows === 1 ? 50 : (p.r / (rows - 1)) * 100
          return (
            <motion.div
              key={`${src}-${p.i}`}
              className="absolute"
              style={{
                left: `${left}%`,
                top: `${top}%`,
                width: `${w + 0.28}%`,
                height: `${h + 0.28}%`,
                backgroundImage: `url('${src}')`,
                backgroundSize: `${cols * 100}% ${rows * 100}%`,
                backgroundPosition: `${posX}% ${posY}%`,
                backgroundRepeat: 'no-repeat',
                willChange: 'transform, opacity',
              }}
              initial={{ x: p.dx, y: p.dy, opacity: 0, rotate: p.rot, scale: p.sc, filter: 'blur(7px)' }}
              animate={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1, filter: 'blur(0px)' }}
              transition={{ duration: 2.35, delay: p.delay, ease: [0.16, 1, 0.3, 1] }}
            />
          )
        })}
      </div>
      <div className="absolute inset-0 bg-black/28" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/40" aria-hidden="true" />

      <div className="relative z-10 flex max-w-5xl flex-col items-center text-center">
        <motion.p
          initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 1.1, delay: 1.65, ease: [0.22, 1, 0.36, 1] }}
          className="mb-4 text-xs font-semibold uppercase tracking-[0.35em] text-[#FFE7D2]/90 sm:text-sm"
        >
          From my heart
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 28, scale: 0.96, filter: 'blur(10px)' }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1.25, delay: 1.9, ease: [0.16, 1, 0.3, 1] }}
          className="px-2 text-5xl leading-tight tracking-wide text-white sm:text-6xl md:text-7xl"
          style={{
            fontFamily: "'Great Vibes', cursive",
            textShadow:
              "0 0 12px rgba(255, 220, 180, 0.9), 0 0 25px rgba(255, 180, 130, 0.7), 0 2px 4px rgba(0,0,0,0.5)",
          }}
        >
          My apologies, please give me
          <br />
          a chance to make it right
        </motion.h1>
      </div>
    </section>
  )
}

function CornerFlourish({ position }) {
  const placement = {
    'top-left': '-left-5 -top-5',
    'top-right': '-right-5 -top-5',
    'bottom-left': '-left-5 -bottom-5',
    'bottom-right': '-right-5 -bottom-5',
  }
  const mirror = {
    'top-left': 'none',
    'top-right': 'scaleX(-1)',
    'bottom-left': 'scaleY(-1)',
    'bottom-right': 'scale(-1)',
  }
  const gradId = `flourish-${position}`
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute ${placement[position]} h-20 w-20 sm:h-28 sm:w-28`} style={{ transform: mirror[position] }}>
      <motion.svg
        viewBox="0 0 100 100"
        className="h-full w-full"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: [0.7, 1, 0.7], scale: [1, 1.05, 1], rotate: [0, 3, -3, 0] }}
        transition={{ opacity: { duration: 3, repeat: Infinity, ease: 'easeInOut' }, scale: { duration: 4, repeat: Infinity, ease: 'easeInOut' }, rotate: { duration: 6, repeat: Infinity, ease: 'easeInOut' }, delay: 0.4 }}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C81E4C" />
            <stop offset="55%" stopColor="#E86A8A" />
            <stop offset="100%" stopColor="#E8B07A" />
          </linearGradient>
        </defs>
        <path d="M6 92 C6 48 26 20 70 10" fill="none" stroke={`url(#${gradId})`} strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        <path d="M18 66 C28 54 42 56 46 44 C34 42 22 48 18 66 Z" fill={`url(#${gradId})`} opacity="0.55" />
        <path d="M44 32 C54 22 68 24 74 36 C62 40 50 40 44 32 Z" fill={`url(#${gradId})`} opacity="0.4" />
        <path d="M40 34 C47 24 62 26 62 38 C62 48 47 56 40 64 C33 56 18 48 18 38 C18 26 33 24 40 34 Z" fill={`url(#${gradId})`} opacity="0.9" />
        <circle cx="84" cy="16" r="3" fill="#E8B07A" />
        <circle cx="12" cy="42" r="2.2" fill="#E86A8A" />
        <path d="M78 56 L80 62 L86 64 L80 66 L78 72 L76 66 L70 64 L76 62 Z" fill="#E8B07A" opacity="0.85" />
      </motion.svg>
    </div>
  )
}

function SideGarland({ side }) {
  const isLeft = side === 'left'
  return (
    <motion.div
      aria-hidden="true"
      className={`pointer-events-none absolute top-1/2 hidden -translate-y-1/2 flex-col items-center gap-4 md:flex ${isLeft ? 'left-4 lg:left-10' : 'right-4 lg:right-10'}`}
      animate={{ y: ['-50%', '-54%', '-50%'], opacity: [0.55, 0.95, 0.55] }}
      transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: isLeft ? 0 : 0.8 }}
    >
      <span className="text-lg text-[#E86A8A]/70">✦</span>
      <div className="h-16 w-[1.5px] rounded-full" style={{ background: 'linear-gradient(180deg, transparent, #E8A0B5, transparent)' }} />
      <motion.span className="text-2xl text-[#D94F78]/75 drop-shadow-[0_0_10px_rgba(200,30,76,0.35)]" animate={{ scale: [1, 1.18, 1], rotate: [0, -10, 10, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}>♥</motion.span>
      <span className="text-sm text-[#E8B07A]/80">✧</span>
      <motion.span className="text-xl text-[#E86A8A]/70" animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }} transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}>♥</motion.span>
      <div className="h-16 w-[1.5px] rounded-full" style={{ background: 'linear-gradient(180deg, transparent, #E8A0B5, transparent)' }} />
      <span className="text-lg text-[#E8B07A]/80">✦</span>
    </motion.div>
  )
}

function IntroStep({ data }) {
  return (
    <section className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden px-5 pb-28 pt-10 sm:px-8" style={{ background: 'linear-gradient(145deg, #FFF5F7 0%, #FFE3EC 36%, #FDE9DC 72%, #FFF7F0 100%)' }}>
      {/* Subtle decorative pattern */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-45" style={{ backgroundImage: 'radial-gradient(rgba(200,30,76,0.13) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

      {/* Animated gradient orbs */}
      <motion.div aria-hidden="true" className="pointer-events-none absolute -left-28 -top-24 h-96 w-96 rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(232,106,138,0.45) 0%, rgba(232,106,138,0) 70%)' }} animate={{ x: [0, 45, -20, 0], y: [0, 30, -15, 0], scale: [1, 1.15, 0.95, 1] }} transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 h-[28rem] w-[28rem] rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(246,193,143,0.5) 0%, rgba(246,193,143,0) 70%)' }} animate={{ x: [0, -40, 20, 0], y: [0, -30, 15, 0], scale: [1, 1.12, 0.92, 1] }} transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 65%)' }} animate={{ scale: [1, 1.18, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }} />

      {/* Floating sparkles & hearts around all sides */}
      {[
        { left: '8%', top: '14%', delay: 0, size: 'text-xl' },
        { left: '90%', top: '18%', delay: 0.7, size: 'text-2xl' },
        { left: '12%', top: '80%', delay: 1.3, size: 'text-lg' },
        { left: '88%', top: '78%', delay: 0.4, size: 'text-xl' },
        { left: '50%', top: '7%', delay: 1.1, size: 'text-base' },
        { left: '50%', top: '91%', delay: 0.9, size: 'text-lg' },
      ].map((s, i) => (
        <motion.span key={i} aria-hidden="true" className={`pointer-events-none absolute ${s.size} text-[#E26A8A]/60 drop-shadow-[0_0_10px_rgba(232,106,138,0.5)]`} style={{ left: s.left, top: s.top }} animate={{ y: [0, -16, 0], rotate: [0, i % 2 ? 12 : -12, 0], opacity: [0.35, 0.9, 0.35] }} transition={{ duration: 3.6 + i * 0.4, repeat: Infinity, delay: s.delay, ease: 'easeInOut' }}>
          {i % 2 === 0 ? '✦' : '♥'}
        </motion.span>
      ))}

      {/* Left / right coded garlands */}
      <SideGarland side="left" />
      <SideGarland side="right" />

      {/* Top & bottom coded ornaments */}
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-3 w-36 -translate-x-1/2 sm:top-6 sm:w-44">
        <motion.svg viewBox="0 0 160 46" className="w-full" animate={{ y: [0, 5, 0], opacity: [0.75, 1, 0.75] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
          <defs>
            <linearGradient id="topOrnament" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E86A8A" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#C81E4C" />
              <stop offset="100%" stopColor="#E86A8A" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <path d="M6 28 C42 6 118 6 154 28" fill="none" stroke="url(#topOrnament)" strokeWidth="1.6" />
          <path d="M80 32 C86 24 98 26 98 35 C98 43 86 48 80 54 C74 48 62 43 62 35 C62 26 74 24 80 32 Z" fill="#C81E4C" opacity="0.85" />
          <circle cx="42" cy="18" r="3" fill="#E8B07A" />
          <circle cx="118" cy="18" r="3" fill="#E8B07A" />
          <path d="M24 22 L26 26 L30 28 L26 30 L24 34 L22 30 L18 28 L22 26 Z" fill="#E86A8A" opacity="0.7" />
          <path d="M136 22 L138 26 L142 28 L138 30 L136 34 L134 30 L130 28 L134 26 Z" fill="#E86A8A" opacity="0.7" />
        </motion.svg>
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute bottom-3 left-1/2 w-48 -translate-x-1/2 opacity-80 sm:bottom-6 sm:w-56">
        <motion.svg viewBox="0 0 220 38" className="w-full" animate={{ y: [0, -4, 0] }} transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}>
          <path d="M8 12 C60 34 160 34 212 12" fill="none" stroke="#E8B07A" strokeWidth="1.5" strokeDasharray="3 5" opacity="0.7" />
          <path d="M110 20 C114 15 122 16 122 22 C122 28 114 32 110 36 C106 32 98 28 98 22 C98 16 106 15 110 20 Z" fill="#E86A8A" opacity="0.8" />
          <circle cx="60" cy="23" r="2.5" fill="#C81E4C" opacity="0.65" />
          <circle cx="160" cy="23" r="2.5" fill="#C81E4C" opacity="0.65" />
        </motion.svg>
      </div>

      <motion.div
        className="relative w-full max-w-2xl"
        animate={{ y: [0, -7, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* Rotating gradient halo behind card */}
        <motion.div aria-hidden="true" className="pointer-events-none absolute -inset-4 rounded-[2.75rem] opacity-55 blur-2xl" style={{ background: 'conic-gradient(from 0deg, rgba(232,106,138,0.45), rgba(246,193,143,0.45), rgba(255,255,255,0.2), rgba(232,106,138,0.45))' }} animate={{ rotate: 360 }} transition={{ duration: 18, repeat: Infinity, ease: 'linear' }} />

        {/* Four corner flourishes */}
        <CornerFlourish position="top-left" />
        <CornerFlourish position="top-right" />
        <CornerFlourish position="bottom-left" />
        <CornerFlourish position="bottom-right" />

        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full overflow-hidden rounded-[2rem] border border-white/85 bg-white/60 px-8 py-10 text-center shadow-[0_35px_90px_-30px_rgba(180,45,85,0.45)] backdrop-blur-xl sm:px-12 sm:py-14"
          style={{ backgroundImage: 'linear-gradient(160deg, rgba(255,255,255,0.88) 0%, rgba(255,240,245,0.72) 50%, rgba(255,246,236,0.78) 100%)' }}
        >
          {/* Inner double frame + corner beads */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-[1.5rem] border border-[#E9B6C5]/50" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-4 rounded-[1.4rem] border border-white/80" />
          {[['left-5 top-5'], ['right-5 top-5'], ['left-5 bottom-5'], ['right-5 bottom-5']].map(([pos], i) => (
            <span key={i} aria-hidden="true" className={`pointer-events-none absolute ${pos} h-2 w-2 rounded-full`} style={{ background: 'linear-gradient(135deg, #C81E4C, #E8B07A)' }} />
          ))}

          {/* Top & bottom gradient ribbon accents */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-1 rounded-b-full" style={{ background: 'linear-gradient(90deg, transparent, #E86A8A, #E8B07A, #E86A8A, transparent)' }} />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 bottom-0 h-1 rounded-t-full" style={{ background: 'linear-gradient(90deg, transparent, #E8B07A, #E86A8A, #E8B07A, transparent)' }} />

          {/* gradient border glow */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[2rem] p-[2px]" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.95), rgba(232,106,138,0.45), rgba(246,193,143,0.5), rgba(255,255,255,0.95))', WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude' }} />
          {/* shimmer sweep */}
          <motion.div aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-18deg]" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.65), transparent)' }} animate={{ x: ['0%', '320%'] }} transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.5 }} />

          <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 180, damping: 14, delay: 0.15 }} className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full text-2xl text-white shadow-[0_12px_32px_-8px_rgba(200,30,76,0.65)] ring-4 ring-white/80" style={{ background: 'linear-gradient(135deg, #F37A99 0%, #C81E4C 100%)' }}>
            ♥
          </motion.div>

          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }} className="relative mt-6 text-[11px] font-semibold uppercase tracking-[0.4em] text-[#B35A72] sm:text-xs">
            A message for you
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ delay: 0.45, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="relative mt-4 font-serif text-5xl font-bold tracking-tight sm:text-6xl md:text-7xl"
            style={{ background: 'linear-gradient(120deg, #9E1239 0%, #C81E4C 38%, #E86A8A 65%, #D99B6C 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}
          >
            Sorry {data.recipientName || 'there'}
          </motion.h1>

          <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.75, duration: 0.7, ease: 'easeOut' }} className="relative mx-auto mt-5 h-[2px] w-24 rounded-full" style={{ background: 'linear-gradient(90deg, transparent, #E86A8A, #D99B6C, transparent)' }} />

          <motion.p initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85, duration: 0.75 }} className="relative mx-auto mt-6 max-w-lg text-base leading-relaxed text-[#6E4E58] sm:text-xl">
            {data.senderName ? <>It&apos;s me, <span className="font-semibold text-[#B31945]">{data.senderName}</span>.</> : <>It&apos;s me.</>} I have something honest to tell you.
          </motion.p>

          {data.mood && MOOD_LABEL[data.mood] && (
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.05, duration: 0.55 }} className="relative mt-7 inline-flex items-center gap-2 rounded-full border border-white/90 px-5 py-2.5 text-sm font-medium text-[#8E3D56] shadow-[0_10px_28px_-12px_rgba(200,30,76,0.45)]" style={{ background: 'linear-gradient(110deg, rgba(255,255,255,0.95), rgba(255,236,242,0.9))' }}>
              <motion.span aria-hidden="true" animate={{ rotate: [0, -12, 12, 0], scale: [1, 1.18, 1] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>{MOOD_EMOJI[data.mood]}</motion.span>
              <span>{MOOD_LABEL[data.mood]}</span>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </section>
  )
}

function WhatHappenedStep({ data }) {
  return (
    <section className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden px-5 pb-28 pt-10 sm:px-8" style={{ background: 'linear-gradient(155deg, #FFF6F3 0%, #FFE7EC 45%, #FBE0E6 78%, #FFF5E8 100%)' }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(rgba(200,30,76,0.12) 1px, transparent 1px)', backgroundSize: '26px 26px' }} />
      <motion.div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-20 h-96 w-96 rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(232,106,138,0.4) 0%, rgba(232,106,138,0) 70%)' }} animate={{ x: [0, 38, -15, 0], y: [0, 24, -10, 0], scale: [1, 1.12, 1] }} transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 h-[26rem] w-[26rem] rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(246,193,143,0.45) 0%, rgba(246,193,143,0) 70%)' }} animate={{ x: [0, -34, 15, 0], y: [0, -24, 10, 0], scale: [1, 1.12, 1] }} transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }} />
      {[
        { left: '10%', top: '22%', delay: 0 },
        { left: '88%', top: '26%', delay: 0.7 },
        { left: '14%', top: '76%', delay: 1.1 },
        { left: '86%', top: '74%', delay: 0.4 },
      ].map((s, i) => (
        <motion.span key={i} aria-hidden="true" className="pointer-events-none absolute text-xl text-[#E26A8A]/55" style={{ left: s.left, top: s.top }} animate={{ y: [0, -16, 0], rotate: [0, i % 2 ? 12 : -12, 0], opacity: [0.3, 0.9, 0.3] }} transition={{ duration: 3.8 + i * 0.4, repeat: Infinity, delay: s.delay, ease: 'easeInOut' }}>
          {i % 2 === 0 ? '✦' : '♥'}
        </motion.span>
      ))}

      <div className="relative w-full max-w-2xl">
        <motion.div aria-hidden="true" className="pointer-events-none absolute -inset-4 rounded-[2.75rem] opacity-50 blur-2xl" style={{ background: 'conic-gradient(from 0deg, rgba(232,106,138,0.45), rgba(246,193,143,0.45), rgba(255,255,255,0.2), rgba(232,106,138,0.45))' }} animate={{ rotate: 360 }} transition={{ duration: 20, repeat: Infinity, ease: 'linear' }} />
        <CornerFlourish position="top-left" />
        <CornerFlourish position="top-right" />
        <CornerFlourish position="bottom-left" />
        <CornerFlourish position="bottom-right" />

        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-[2rem] border border-white/90 px-7 py-10 text-center shadow-[0_38px_95px_-30px_rgba(180,45,85,0.45)] backdrop-blur-xl sm:px-12 sm:py-14"
          style={{ backgroundImage: 'linear-gradient(165deg, rgba(255,255,255,0.92) 0%, rgba(255,243,246,0.82) 52%, rgba(255,248,238,0.88) 100%)' }}
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-[1.5rem] border border-[#E9B6C5]/50" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-1 rounded-b-full" style={{ background: 'linear-gradient(90deg, transparent, #E86A8A, #E8B07A, #E86A8A, transparent)' }} />
          <motion.div aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-18deg]" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)' }} animate={{ x: ['0%', '320%'] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.6 }} />

          <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 180, damping: 14 }} className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full text-xl text-white shadow-[0_12px_30px_-8px_rgba(200,30,76,0.6)] ring-4 ring-white/85" style={{ background: 'linear-gradient(135deg, #F37A99 0%, #C81E4C 100%)' }}>
            ✦
          </motion.div>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6 }} className="relative mt-5 text-[11px] font-semibold uppercase tracking-[0.38em] text-[#B35A72] sm:text-xs">
            Let me explain
          </motion.p>
          <motion.h2 initial={{ opacity: 0, y: 22, filter: 'blur(7px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.32, duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="relative mt-3 font-serif text-4xl font-bold tracking-tight sm:text-5xl" style={{ background: 'linear-gradient(120deg, #9E1239 0%, #C81E4C 50%, #D99B6C 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
            What happened
          </motion.h2>
          <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.5, duration: 0.7 }} className="relative mx-auto mt-4 h-[2px] w-20 rounded-full" style={{ background: 'linear-gradient(90deg, transparent, #E86A8A, transparent)' }} />

          <motion.blockquote
            initial={{ opacity: 0, y: 22, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ delay: 0.65, duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="relative mt-7 rounded-2xl border border-[#F0D4DC] px-5 py-6 text-left shadow-[0_12px_30px_-20px_rgba(180,45,85,0.4)] sm:px-8 sm:py-7"
            style={{ background: 'linear-gradient(135deg, rgba(255,240,245,0.95), rgba(255,248,240,0.92))' }}
          >
            <span aria-hidden="true" className="absolute inset-y-3 left-0 w-1 rounded-r-full" style={{ background: 'linear-gradient(180deg, #E86A8A, #E8B07A)' }} />
            <span aria-hidden="true" className="absolute right-5 top-2 font-serif text-5xl leading-none text-[#E8B07A]/35">“</span>
            <p className="font-serif text-lg italic leading-relaxed text-[#5D434B] sm:text-xl sm:leading-9">{data.whatHappened}</p>
          </motion.blockquote>
        </motion.div>
      </div>
    </section>
  )
}

function WritingPen() {
  return (
    <motion.span
      aria-hidden="true"
      className="relative ml-[2px] inline-block h-[1.1em] w-[1em] align-[-0.18em]"
      animate={{ y: [0, -2.5, 0], rotate: [-16, -9, -16] }}
      transition={{ duration: 0.3, repeat: Infinity, ease: 'easeInOut' }}
    >
      <svg viewBox="0 0 24 24" className="h-full w-full drop-shadow-[0_2px_4px_rgba(90,30,50,0.45)]">
        <path d="M19 3 L21 5 L10 16 L8 14 Z" fill="#C81E4C" />
        <path d="M8 14 L10 16 L5 21 L3 19 Z" fill="#E8B07A" />
        <path d="M5 21 L10 16" stroke="#7A3B54" strokeWidth="0.8" />
        <circle cx="4.5" cy="20.5" r="1.2" fill="#C81E4C" />
      </svg>
      <span className="absolute -bottom-0.5 left-0 h-1.5 w-1.5 rounded-full bg-[#C81E4C]/80 shadow-[0_0_8px_#E86A8A]" />
    </motion.span>
  )
}

function LetterStep({ data }) {
  const fullText = String(data.apologyLetter || '')
  const [visibleCount, setVisibleCount] = useState(0)
  const writing = visibleCount < fullText.length
  const timerRef = useRef(null)

  useEffect(() => {
    if (!fullText) return undefined
    const charsPerTick = fullText.length > 1200 ? 2 : 1
    const tickMs = Math.max(32, Math.min(75, Math.floor(15000 / (fullText.length / charsPerTick))))
    timerRef.current = window.setInterval(() => {
      setVisibleCount((n) => (n >= fullText.length ? n : Math.min(n + charsPerTick, fullText.length)))
    }, tickMs)
    return () => window.clearInterval(timerRef.current)
  }, [fullText])

  const revealAll = () => {
    window.clearInterval(timerRef.current)
    setVisibleCount(fullText.length)
  }

  return (
    <section className="relative flex min-h-[100svh] w-full items-center justify-center overflow-hidden px-5 pb-28 pt-10 sm:px-8" style={{ background: 'linear-gradient(155deg, #FFF8F4 0%, #FFE9EE 40%, #FBE0E6 75%, #FFF3E6 100%)' }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-45" style={{ backgroundImage: 'radial-gradient(rgba(200,30,76,0.12) 1px, transparent 1px)', backgroundSize: '26px 26px' }} />
      <motion.div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-20 h-96 w-96 rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(232,106,138,0.42) 0%, rgba(232,106,138,0) 70%)' }} animate={{ x: [0, 40, -15, 0], y: [0, 25, -10, 0], scale: [1, 1.14, 1] }} transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 h-[28rem] w-[28rem] rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(246,193,143,0.48) 0%, rgba(246,193,143,0) 70%)' }} animate={{ x: [0, -35, 15, 0], y: [0, -25, 10, 0], scale: [1, 1.12, 1] }} transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }} />

      {[
        { left: '9%', top: '20%', delay: 0 },
        { left: '90%', top: '24%', delay: 0.8 },
        { left: '12%', top: '78%', delay: 1.2 },
        { left: '88%', top: '76%', delay: 0.4 },
      ].map((s, i) => (
        <motion.span key={i} aria-hidden="true" className="pointer-events-none absolute text-xl text-[#E26A8A]/55 drop-shadow-[0_0_10px_rgba(232,106,138,0.45)]" style={{ left: s.left, top: s.top }} animate={{ y: [0, -18, 0], rotate: [0, i % 2 ? 14 : -14, 0], opacity: [0.3, 0.9, 0.3] }} transition={{ duration: 3.8 + i * 0.5, repeat: Infinity, delay: s.delay, ease: 'easeInOut' }}>
          {i % 2 === 0 ? '✦' : '♥'}
        </motion.span>
      ))}

      <div className="relative w-full max-w-3xl">
        <motion.div aria-hidden="true" className="pointer-events-none absolute -inset-4 rounded-[2.75rem] opacity-50 blur-2xl" style={{ background: 'conic-gradient(from 0deg, rgba(232,106,138,0.45), rgba(246,193,143,0.45), rgba(255,255,255,0.2), rgba(232,106,138,0.45))' }} animate={{ rotate: 360 }} transition={{ duration: 20, repeat: Infinity, ease: 'linear' }} />
        <CornerFlourish position="top-left" />
        <CornerFlourish position="top-right" />
        <CornerFlourish position="bottom-left" />
        <CornerFlourish position="bottom-right" />

        <motion.article
          initial={{ opacity: 0, y: 42, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-[2rem] border border-white/90 px-4 py-8 text-center shadow-[0_38px_95px_-30px_rgba(180,45,85,0.45)] backdrop-blur-xl sm:px-12 sm:py-12"
          style={{ backgroundImage: 'linear-gradient(165deg, rgba(255,255,255,0.92) 0%, rgba(255,243,246,0.82) 52%, rgba(255,248,238,0.88) 100%)' }}
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-[1.5rem] border border-[#E9B6C5]/50" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 top-0 h-1 rounded-b-full" style={{ background: 'linear-gradient(90deg, transparent, #E86A8A, #E8B07A, #E86A8A, transparent)' }} />
          <motion.div aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-18deg]" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)' }} animate={{ x: ['0%', '320%'] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.6 }} />

          <motion.div initial={{ scale: 0, rotate: -25 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 170, damping: 13, delay: 0.1 }} className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full text-xl text-white shadow-[0_12px_30px_-8px_rgba(200,30,76,0.65)] ring-4 ring-white/85" style={{ background: 'linear-gradient(135deg, #F37A99 0%, #C81E4C 100%)' }}>
            ♥
          </motion.div>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.6 }} className="relative mt-4 text-[11px] font-semibold uppercase tracking-[0.38em] text-[#B35A72] sm:text-xs">
            From the heart
          </motion.p>
          <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.4, duration: 0.7 }} className="relative mx-auto mt-4 h-[2px] w-20 rounded-full" style={{ background: 'linear-gradient(90deg, transparent, #E86A8A, transparent)' }} />

          <div
            className="relative mt-7 rounded-2xl border border-[#F0DCE1] px-3 py-5 text-left sm:px-8 sm:py-8"
            style={{
              backgroundImage: 'repeating-linear-gradient(180deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0) 33px, rgba(232,160,181,0.22) 34px), linear-gradient(160deg, rgba(255,253,251,0.95), rgba(255,246,248,0.85))',
              backgroundPosition: '0 6px, 0 0',
            }}
          >
            <p
              className="min-h-[3rem] whitespace-pre-wrap text-[17px] leading-[2rem] text-[#3F2F34] sm:text-[1.35rem] sm:leading-[2.75rem]"
              style={{ fontFamily: "'Shantell Sans', 'Great Vibes', cursive", letterSpacing: '0.01em' }}
            >
              {fullText.slice(0, visibleCount)}
              {writing && <WritingPen />}
            </p>

            {writing && (
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#F0DCE1] pt-3">
                <span className="flex items-center gap-2 text-[11px] font-medium tracking-wide text-[#B35A72]">
                  <motion.span className="h-1.5 w-1.5 rounded-full bg-[#C81E4C]" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 0.9, repeat: Infinity }} />
                  Writing from my heart...
                </span>
                <button type="button" onClick={revealAll} className="text-[11px] font-medium text-[#A61731] underline underline-offset-4 transition-colors hover:text-[#C81E4C]">
                  Show full letter
                </button>
              </div>
            )}
          </div>

          {!writing && (
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="relative mt-7 text-right sm:text-center">
              <span className="font-serif text-xl italic text-[#A03A58]">— {data.senderName || 'Me'}</span>
              <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.6, delay: 0.15 }} className="ml-auto mt-2 h-[2px] w-16 rounded-full sm:mx-auto" style={{ background: 'linear-gradient(90deg, transparent, #E86A8A, transparent)' }} />
            </motion.div>
          )}
        </motion.article>
      </div>
    </section>
  )
}

function ApologyReveal({ data, autoStart = true }) {
  const photos = (data.photos || []).map((p) => ({ ...p, src: assetUrl(p.url) })).filter((p) => p.src)
  const [activePhoto, setActivePhoto] = useState(null)

  const steps = [
    { id: 'hero', label: 'Opening' },
    { id: 'intro', label: 'Message' },
    ...(data.whatHappened ? [{ id: 'what', label: 'What happened' }] : []),
    { id: 'letter', label: 'From the heart' },
    ...(Array.isArray(data.promises) && data.promises.length > 0 ? [{ id: 'promises', label: 'Promises' }] : []),
    ...(photos.length > 0 ? [{ id: 'photos', label: 'Memories' }] : []),
    { id: 'video', label: 'A little note' },
  ]
  const [index, setIndex] = useState(0)
  const current = steps[index] || steps[0]
  const isLast = index === steps.length - 1

  const goTo = (i) => { if (i === index) return; playClick(); setIndex(i); window.scrollTo(0, 0) }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        setIndex((i) => Math.min(i + 1, steps.length - 1))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setIndex((i) => Math.max(i - 1, 0))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [steps.length])

  useEffect(() => { window.scrollTo(0, 0) }, [index])

  // Hero auto-slides to the styled second step only after the unlock overlay is gone.
  useEffect(() => {
    if (!autoStart || current.id !== 'hero') return undefined
    const timer = window.setTimeout(() => setIndex(1), 4500)
    return () => window.clearTimeout(timer)
  }, [autoStart, current.id])

  // Keep hero/video steps fixed to the viewport (no scrolling).
  useEffect(() => {
    if (current.id !== 'hero' && current.id !== 'video') return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [current.id])

  const renderStep = () => {
    switch (current.id) {
      case 'hero':
        return <ApologyHero />
      case 'intro':
        return <IntroStep data={data} />
      case 'what':
        return <WhatHappenedStep data={data} />
      case 'letter':
        return <LetterStep data={data} />
      case 'promises':
        return <PromisesReveal promises={data.promises} />
      case 'photos':
        return <MemoryPhotosStep photos={photos} onOpenPhoto={setActivePhoto} />
      case 'video':
        return (
          <div className="relative mx-auto flex min-h-[calc(100svh-150px)] w-full max-w-6xl items-center justify-center overflow-hidden px-4 pb-28 pt-2 sm:px-8">
            <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden="true">
              {[
                { left: '6%', top: '16%', size: 22, d: 6.5, delay: 0 },
                { left: '12%', top: '62%', size: 16, d: 7.2, delay: 0.6 },
                { left: '20%', top: '34%', size: 12, d: 5.8, delay: 1.1 },
                { left: '78%', top: '18%', size: 20, d: 6.8, delay: 0.3 },
                { left: '86%', top: '58%', size: 14, d: 7.6, delay: 1.0 },
                { left: '72%', top: '38%', size: 11, d: 5.6, delay: 1.5 },
              ].map((f, i) => (
                <motion.span
                  key={i}
                  className="absolute text-[#E7A9B8]"
                  style={{ left: f.left, top: f.top, fontSize: f.size }}
                  animate={{ y: [0, -14, 0, 10, 0], x: [0, 6, 0, -6, 0], opacity: [0.25, 0.7, 0.35, 0.65, 0.25], rotate: [0, 10, 0, -10, 0] }}
                  transition={{ duration: f.d, repeat: Infinity, ease: 'easeInOut', delay: f.delay }}
                >
                  ✦
                </motion.span>
              ))}

              <motion.div className="absolute left-[3%] top-[18%] hidden lg:block" animate={{ y: [0, -10, 0], rotate: [-4, 2, -4] }} transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}>
                <div className="w-[150px] rounded-2xl border border-[#ECD7DD] bg-white/80 p-2 shadow-[0_14px_30px_-18px_rgba(70,35,45,0.35)] backdrop-blur-sm">
                  <img src="/appology/apo/sorry1.jpeg" alt="" className="aspect-[4/5] w-full rounded-xl object-cover opacity-90" />
                </div>
              </motion.div>
              <motion.div className="absolute right-[3%] top-[20%] hidden lg:block" animate={{ y: [0, 10, 0], rotate: [4, -2, 4] }} transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}>
                <div className="w-[150px] rounded-2xl border border-[#ECD7DD] bg-white/80 p-2 shadow-[0_14px_30px_-18px_rgba(70,35,45,0.35)] backdrop-blur-sm">
                  <img src="/appology/apo/sorry2.jpeg" alt="" className="aspect-[4/5] w-full rounded-xl object-cover opacity-90" />
                </div>
              </motion.div>

              <motion.div className="absolute left-[8%] bottom-[18%] h-28 w-28 rounded-full bg-[#F7DDE5]/50 blur-2xl" animate={{ scale: [1, 1.2, 1], opacity: [0.35, 0.7, 0.35] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} />
              <motion.div className="absolute right-[8%] bottom-[16%] h-32 w-32 rounded-full bg-[#FBE8D8]/55 blur-2xl" animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.7, 0.35] }} transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }} />
            </div>

            <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="relative z-10 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#B35A72]">A little something for you</p>
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="mx-auto mt-5 w-full max-w-[340px] overflow-hidden rounded-[1.75rem] border border-[#ECD7DD] bg-white p-2 shadow-[0_18px_45px_-20px_rgba(70,35,45,0.35)] sm:max-w-[420px]"
              >
                <video
                  className="aspect-[9/16] max-h-[66svh] w-full rounded-[1.25rem] bg-[#F7F1F2] object-cover"
                  src="/appology/apo/sorry_video.mp4"
                  controls
                  playsInline
                  preload="metadata"
                />
              </motion.div>
              <p className="mt-3 text-sm text-[#8A6A72]">Press play when you're ready.</p>
            </motion.section>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className={`relative w-full bg-gradient-to-b from-[#F9EEF0] via-[#FAF7F5] to-[#F6ECE8] ${(current.id === 'hero' || current.id === 'video') ? 'h-[100svh] overflow-hidden' : 'min-h-[100svh] overflow-x-hidden'}`}>
      <div className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-[#F3C9D4]/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 top-[35%] h-72 w-72 rounded-full bg-[#F7DCC8]/35 blur-3xl" />

      {current.id !== 'hero' && (
        <div className="relative z-20 mx-auto flex w-full max-w-3xl items-center justify-center gap-2 px-6 pt-6">
          {steps.map((s, i) => (
            <button key={s.id} type="button" onClick={() => goTo(i)} aria-label={`Go to ${s.label}`} aria-current={i === index ? 'step' : undefined} className="group py-2">
              <span className={`block h-1.5 rounded-full transition-all duration-300 ${i === index ? 'w-8 bg-[#C81E4C]' : i < index ? 'w-4 bg-[#D97A8A]' : 'w-4 bg-[#E7C9D0] group-hover:bg-[#D97A8A]'}`} />
            </button>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={current.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
          {renderStep()}
        </motion.div>
      </AnimatePresence>

      {current.id !== 'hero' && (
      <div className="fixed bottom-0 left-1/2 z-40 flex w-full max-w-2xl -translate-x-1/2 items-center justify-between gap-4 border-t border-white/60 bg-[#FAF7F5]/92 px-6 py-4 backdrop-blur-md sm:mb-4 sm:rounded-2xl sm:border sm:shadow-[0_-10px_30px_-20px_rgba(120,50,70,0.35)]">
        <button type="button" onClick={() => setIndex((i) => Math.max(i - 1, 0))} disabled={index === 0} className="inline-flex items-center gap-2 rounded-xl border border-[#E8DFDC] bg-white/75 px-5 py-3 text-sm font-medium text-[#6E6365] transition-all hover:border-[#E7B8C5] hover:text-[#A61731] disabled:cursor-not-allowed disabled:opacity-40">
          <span aria-hidden="true">←</span> Back
        </button>
        <p className="text-xs font-medium tracking-wide text-[#9A848A]">{index + 1} / {steps.length}</p>
        <button type="button" onClick={() => { if (isLast) { playClick(); setIndex(0); window.scrollTo(0,0); } else { playClick(); setIndex((i) => Math.min(i + 1, steps.length - 1)); } }} className="inline-flex items-center gap-2 rounded-xl bg-[#C81E4C] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#AE1840]">
          {isLast ? 'See again' : current.id === 'hero' ? 'Open message' : 'Continue'} <span aria-hidden="true">→</span>
        </button>
      </div>
      )}

      <AnimatePresence>
        {activePhoto !== null && photos[activePhoto] && (
          <motion.div className="fixed inset-0 z-[120] flex items-center justify-center bg-[rgba(30,16,20,0.72)] p-4 backdrop-blur-md sm:p-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setActivePhoto(null)} role="dialog" aria-modal="true">
            <motion.div className="relative w-full max-w-[min(90vw,760px)] rounded-sm bg-white p-3 pb-5 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.65)] sm:p-4 sm:pb-7" initial={{ y: 24, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 16, scale: 0.97, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
              <img src={photos[activePhoto].src} alt={photos[activePhoto].filename || 'Memory'} className="block max-h-[72vh] w-full rounded-[2px] object-contain bg-[#FAF7F7]" />
            </motion.div>
            <button type="button" onClick={() => setActivePhoto(null)} aria-label="Close" className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-xl font-medium text-[#5A2D3A] shadow-lg">x</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const APOLOGY_INTRO_PHOTOS = [
  { src: '/appology/apo/sorry.jpeg', alt: 'Sorry card' },
  { src: '/appology/apo/sorry1.jpeg', alt: 'Sorry note 1' },
  { src: '/appology/apo/sorry2.jpeg', alt: 'Sorry note 2' },
  { src: '/appology/apo/sorry3.jpeg', alt: 'Sorry note 3' },
]

function MemoryPhotosStep({ photos, onOpenPhoto }) {
  const [deck, setDeck] = useState(() => APOLOGY_INTRO_PHOTOS.map((p, i) => ({ ...p, id: `intro-${i}` })))
  const [leaving, setLeaving] = useState(null)
  const [showUserPhotos, setShowUserPhotos] = useState(false)

  const swipeAway = (dir = 1) => {
    if (leaving || deck.length === 0) return
    const top = deck[0]
    setLeaving({ ...top, dir })
    setDeck((prev) => prev.slice(1))
  }

  useEffect(() => {
    if (deck.length === 0 && !leaving) {
      const t = window.setTimeout(() => setShowUserPhotos(true), 180)
      return () => window.clearTimeout(t)
    }
    return undefined
  }, [deck.length, leaving])

  const handleDragEnd = (_, info) => {
    if (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 500) {
      swipeAway(info.offset.x < 0 ? -1 : 1)
    }
  }

  return (
    <StepShell>
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#B35A72] text-center">A memory worth holding on to</p>

        <AnimatePresence mode="wait">
          {!showUserPhotos ? (
            <motion.div key="intro-deck" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.45 }} className="mt-6">
              <p className="text-center text-sm text-[#8A6A72]">Swipe the cards aside</p>
              <div className="relative mx-auto mt-5 h-[420px] w-full max-w-[300px] sm:h-[500px] sm:max-w-[340px]">
                {deck.length === 0 && !leaving && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-3xl border border-dashed border-[#E7C9D0] bg-white/40 text-sm text-[#A0898D]">
                    Opening memories...
                  </div>
                )}

                {deck.slice(0, 4).map((card, index) => {
                  const isTop = index === 0
                  const rotate = index === 0 ? 0 : index === 1 ? 6 : index === 2 ? -5 : 3
                  const y = index * 8
                  const scale = 1 - index * 0.03
                  return (
                    <motion.div
                      key={card.id}
                      className={`absolute inset-0 rounded-[1.75rem] border border-white/90 bg-white p-2.5 shadow-[0_18px_45px_-20px_rgba(70,35,45,0.45)] ${isTop ? 'cursor-grab active:cursor-grabbing' : ''}`}
                      style={{ zIndex: 20 - index, transformOrigin: 'bottom center' }}
                      initial={{ opacity: 0, scale: 0.9, y: 24 }}
                      animate={{ opacity: 1, y, scale, rotate, x: 0 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                      drag={isTop ? 'x' : false}
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.7}
                      onDragEnd={isTop ? handleDragEnd : undefined}
                      onClick={isTop ? () => swipeAway(1) : undefined}
                    >
                      <img src={card.src} alt={card.alt} className="h-full w-full rounded-[1.25rem] object-cover pointer-events-none select-none" draggable={false} />
                      {isTop && (
                        <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
                          <span className="rounded-full bg-black/35 px-3 py-1 text-[10px] font-medium tracking-wide text-white backdrop-blur-sm">Swipe or tap</span>
                        </div>
                      )}
                    </motion.div>
                  )
                }).reverse()}

                <AnimatePresence>
                  {leaving && (
                    <motion.div
                      key={`leaving-${leaving.id}`}
                      className="absolute inset-0 rounded-[1.75rem] border border-white/90 bg-white p-2.5 shadow-[0_18px_45px_-20px_rgba(70,35,45,0.45)]"
                      style={{ zIndex: 40, transformOrigin: 'bottom center' }}
                      initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                      animate={{ x: leaving.dir * 420, y: 40, rotate: leaving.dir * 18, opacity: 0.2 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                      onAnimationComplete={() => setLeaving(null)}
                    >
                      <img src={leaving.src} alt={leaving.alt} className="h-full w-full rounded-[1.25rem] object-cover pointer-events-none select-none" draggable={false} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <p className="mt-4 text-center text-xs font-medium tracking-wide text-[#A49397]">{Math.max(0, deck.length)} card{deck.length === 1 ? '' : 's'} left</p>
            </motion.div>
          ) : (
            <motion.div key="user-photos" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }} className="mt-4 w-full overflow-hidden">
              {photos.length > 0 ? (
                <div className={`grid grid-cols-2 gap-3 px-1 sm:gap-6 sm:px-3 md:grid-cols-3 lg:gap-8 xl:grid-cols-4 ${photos.length === 1 ? 'mx-auto max-w-[300px] grid-cols-1 sm:max-w-[620px]' : 'mx-auto w-full max-w-[104rem]'}`}>
                  {photos.map((photo, i) => {
                    const tilt = [-6, 5, -4, 7, -5, 4, -7, 6][i % 8]
                    const drift = 10 + (i % 3) * 4
                    const lift = 6 + (i % 2) * 4
                    const dur = 4.8 + (i % 4) * 0.7
                    return (
                      <motion.button
                        key={i}
                        type="button"
                        onClick={() => onOpenPhoto(i)}
                        initial={{ opacity: 0, y: 24, scale: 0.96, rotate: tilt }}
                        animate={{
                          opacity: 1,
                          y: [0, -lift, 0, lift * 0.5, 0],
                          x: [0, drift, 0, -drift, 0],
                          rotate: [tilt, tilt + 1.8, tilt, tilt - 1.8, tilt],
                          scale: 1,
                        }}
                        transition={{
                          opacity: { duration: 0.45, delay: i * 0.06 },
                          scale: { duration: 0.45, delay: i * 0.06 },
                          y: { duration: dur, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 },
                          x: { duration: dur + 0.6, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 },
                          rotate: { duration: dur + 0.3, repeat: Infinity, ease: 'easeInOut', delay: i * 0.2 },
                        }}
                        whileHover={{ y: -10, scale: 1.04, rotate: 0, zIndex: 20 }}
                        className="group relative mx-auto w-full rounded-2xl border border-[#ECD7DD] bg-white p-2 shadow-[0_14px_30px_-14px_rgba(120,50,70,0.38)] sm:p-3"
                        style={{ zIndex: i + 1 }}
                      >
                        <div className="overflow-hidden rounded-xl">
                          <img src={photo.src} alt={photo.filename || `Memory ${i + 1}`} className="aspect-[4/5] w-full object-cover transition duration-500 group-hover:scale-[1.03] sm:aspect-[4/5] lg:aspect-[3/4]" loading="lazy" />
                        </div>
                      </motion.button>
                    )
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#E7C9D0] bg-white/60 px-6 py-10 text-center text-sm text-[#8A6A72]">
                  No photos were added, but the feeling still matters.
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>
    </StepShell>
  )
}

function StepShell({ children, wide = false }) {
  return (
    <div className={`relative mx-auto flex min-h-[68svh] w-full ${wide ? 'max-w-5xl' : 'max-w-3xl'} items-center justify-center px-5 pb-28 pt-10 sm:px-8 sm:pt-14`}>
      <div className="w-full">{children}</div>
    </div>
  )
}

function PromiseSealIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M12 21s-6.716-4.35-9.193-8.72C1.02 9.13 2.11 5.95 4.64 4.2A5.4 5.4 0 0 1 12 5.24 5.4 5.4 0 0 1 19.36 4.2c2.53 1.75 3.62 4.93 1.833 8.08C18.716 16.65 12 21 12 21Z" fill="currentColor" />
    </svg>
  )
}

const PROMISE_CARD_THEMES = [
  { bg: '#FFFCFC', accent: '#D45F79', border: '#ECD7DC', tint: '#FBF1F3' },
  { bg: '#FFFCFA', accent: '#C97A62', border: '#EFE0D9', tint: '#FAF4F1' },
  { bg: '#FCFAFC', accent: '#AE6F8C', border: '#EAE0E6', tint: '#F7F2F5' },
  { bg: '#FAFAFD', accent: '#8572B5', border: '#E4E0EE', tint: '#F4F2F9' },
  { bg: '#FFFBFB', accent: '#C96476', border: '#F0DFE2', tint: '#FBF1F2' },
]

function PromisesReveal({ promises }) {
  const [revealed, setRevealed] = useState(() => promises.map(() => false))
  const [bursting, setBursting] = useState(() => promises.map(() => false))

  const reveal = (i) => {
    if (revealed[i] || bursting[i]) return
    setBursting((prev) => prev.map((v, idx) => (idx === i ? true : v)))
    window.setTimeout(() => {
      setRevealed((prev) => prev.map((v, idx) => (idx === i ? true : v)))
      setBursting((prev) => prev.map((v, idx) => (idx === i ? false : v)))
    }, 520)
  }

  const revealedCount = revealed.filter(Boolean).length

  return (
    <StepShell wide>
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#B35A72] text-center">Promises going forward</p>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-3 text-center text-sm text-[#8A6A72]">
          Tap each seal to open a promise.
        </motion.p>

        <div className="mt-7 grid gap-4 text-left sm:grid-cols-2 sm:gap-5 lg:gap-6">
          {promises.map((promise, i) => {
            const isOpen = revealed[i]
            const isBursting = bursting[i]
            const theme = PROMISE_CARD_THEMES[i % PROMISE_CARD_THEMES.length]
            const pieces = Array.from({ length: 10 }).map((_, k) => {
              const angle = (k / 10) * Math.PI * 2
              const dist = 28 + (k % 3) * 10
              return { id: k, x: Math.cos(angle) * dist, y: Math.sin(angle) * dist - 8, rotate: (k % 2 === 0 ? 1 : -1) * (60 + k * 20), size: 8 + (k % 3) * 4 }
            })

            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: i * 0.06 }}
                className="relative"
              >
                <AnimatePresence mode="wait">
                  {!isOpen ? (
                    <motion.button
                      key="sealed"
                      type="button"
                      onClick={() => reveal(i)}
                      className="group relative flex min-h-[132px] w-full items-center justify-center overflow-visible rounded-2xl border border-b-[4px] px-6 py-4 text-center shadow-[0_10px_26px_-16px_rgba(70,35,45,0.22)] outline-none transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_34px_-16px_rgba(70,35,45,0.28)] sm:px-7 sm:py-5"
                      style={{ backgroundColor: theme.bg, borderColor: `${theme.accent}28`, borderBottomColor: `${theme.accent}85` }}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.92, y: -8 }}
                      whileTap={{ scale: 0.985 }}
                      aria-label={`Reveal promise ${i + 1}`}
                    >
                      <div className="pointer-events-none absolute inset-x-10 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${theme.accent}40, transparent)` }} />
                      <div className="relative z-10 flex flex-col items-center">
                        <motion.div
                          className="relative flex h-14 w-14 items-center justify-center"
                          animate={isBursting ? { scale: [1, 1.28, 0.8], rotate: [0, -10, 10, 0] } : { scale: [1, 1.05, 1] }}
                          transition={isBursting ? { duration: 0.35 } : { duration: 2.2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.15 }}
                        >
                          <span className="flex h-14 w-14 items-center justify-center rounded-full border" style={{ backgroundColor: theme.tint, borderColor: `${theme.accent}30`, color: theme.accent }}>
                            <PromiseSealIcon className="h-7 w-7" />
                          </span>
                          <span className="absolute mt-6 text-[10px] font-bold tracking-wider" style={{ color: theme.accent }}>{i + 1}</span>
                          {isBursting && (
                            <div className="pointer-events-none absolute left-1/2 top-1/2 z-20">
                              {pieces.map((piece) => (
                                <motion.span
                                  key={piece.id}
                                  className="absolute"
                                  style={{ width: piece.size, height: piece.size, marginLeft: -piece.size / 2, marginTop: -piece.size / 2, color: theme.accent }}
                                  initial={{ x: 0, y: 0, opacity: 1, scale: 0.9, rotate: 0 }}
                                  animate={{ x: piece.x, y: piece.y, opacity: 0, scale: 0.35, rotate: piece.rotate }}
                                  transition={{ duration: 0.7, ease: 'easeOut' }}
                                >
                                  <PromiseSealIcon className="h-full w-full" />
                                </motion.span>
                              ))}
                            </div>
                          )}
                        </motion.div>
                        <span className="mt-3 block text-[10px] font-semibold uppercase tracking-[0.24em]" style={{ color: theme.accent }}>
                          {isBursting ? 'Opening...' : `Promise ${String(i + 1).padStart(2, '0')}`}
                        </span>
                        <p className="mt-1 text-xs text-[#9A848A]">Tap to reveal</p>
                      </div>
                    </motion.button>
                  ) : (
                    <motion.div
                      key="open"
                      initial={{ opacity: 0, y: 16, scale: 0.97, filter: 'blur(6px)' }}
                      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      className="group relative flex min-h-[132px] w-full items-start gap-4 overflow-hidden rounded-2xl border border-b-[4px] px-6 py-4 shadow-[0_10px_26px_-16px_rgba(70,35,45,0.2)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_34px_-16px_rgba(70,35,45,0.26)] sm:px-7 sm:py-5"
                      style={{ backgroundColor: theme.bg, borderColor: `${theme.accent}28`, borderBottomColor: `${theme.accent}85` }}
                    >
                      <span className="absolute left-0 top-4 bottom-4 w-1 rounded-full" style={{ backgroundColor: `${theme.accent}CC` }} aria-hidden="true" />
                      <span className="relative z-10 mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border" style={{ backgroundColor: theme.tint, borderColor: `${theme.accent}2A`, color: theme.accent }} aria-hidden="true">
                        <PromiseSealIcon className="h-[18px] w-[18px]" />
                      </span>
                      <div className="relative z-10 min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.24em]" style={{ color: theme.accent }}>
                          Promise {String(i + 1).padStart(2, '0')}
                        </span>
                        <p className="mt-2 text-[15px] leading-7 text-[#4A3A3E] sm:text-base">{promise}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </div>

        <p className="mt-5 text-center text-xs font-medium tracking-wide text-[#A49397]">
          {revealedCount === promises.length ? 'All promises revealed' : `${revealedCount}/${promises.length} promises revealed`}
        </p>
      </motion.section>
    </StepShell>
  )
}
export default function ApologyGiftView() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const { info, error: loadError, loaded, markSettled } = useGiftInfo('apology', slug, getApologyGift)
  const [enteredPin, setEnteredPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [shake, setShake] = useState(false)
  const [isUnlocking, setIsUnlocking] = useState(false)
  const [revealedData, setRevealedData] = useState(null)
  const [showHeartAnim, setShowHeartAnim] = useState(false)
  const [showKeyAnim, setShowKeyAnim] = useState(false)
  const [unlocked, setUnlocked] = useState(false)

  const pinLength = info?.pinLength ?? 4

  const handleCodeSubmit = (event) => {
    event.preventDefault(); playClick()
    const cleaned = code.trim().replace(/^https?:\/\/[^/]+\/apology\/gift\//i, '').replace(/^\/?apology\/gift\//i, '').replace(/[?#].*$/, '').replace(/\/+$/, '')
    if (!cleaned) return
    navigate(`/apology/gift/${encodeURIComponent(cleaned)}`)
  }
  const handleEnteredPinChange = (value) => { playTick(); setPinError(''); setEnteredPin(value.replace(/\D/g, '').slice(0, pinLength)) }
  const handleUnlock = async (event) => {
    event.preventDefault(); if (!slug) return
    setPinError('')
    setIsUnlocking(true)
    try {
      const gift = await unlockApologyGift(slug, enteredPin)
      markSettled()
      try { playChime() } catch { /* ignore audio errors */ }
      setRevealedData(gift)
      setShowHeartAnim(true)
    } catch (err) {
      try { playTick() } catch { /* ignore audio errors */ }
      setPinError(err?.message || 'Incorrect pass. Please try again.')
      setShake(true); window.setTimeout(() => setShake(false), 500)
    } finally {
      setIsUnlocking(false)
    }
  }

  const handleHeartAnimNavigate = useCallback(() => {
    setShowKeyAnim(true)
  }, [])

  const handleHeartAnimComplete = useCallback(() => {
    setShowHeartAnim(false)
  }, [])

  const handleAnimationUnlock = useCallback(() => {
    try { playChime() } catch { /* ignore audio errors */ }
    setUnlocked(true)
    window.scrollTo(0, 0)
    setShowKeyAnim(false)
  }, [])

  if (!slug || (loaded && loadError && !info)) {
    return (
      <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#FAF7F5] px-6 py-16">
        <motion.div initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="relative w-full max-w-md rounded-3xl border border-white/70 bg-white/85 p-8 text-center shadow-xl backdrop-blur-sm sm:p-10">
          <h1 className="font-serif text-3xl font-bold tracking-tight text-[#1E1E1E]">Open your message</h1>
          <p className="mt-2.5 text-sm text-[#6E6365]">Paste the gift link or type the code.</p>
          <form onSubmit={handleCodeSubmit} className="mt-7 flex flex-col gap-3">
            <input autoFocus value={code} onChange={(e) => { playTick(); setCode(e.target.value) }} placeholder="Gift code or link" aria-label="Gift code or link" className="w-full rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-center text-base font-medium text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white" />
            {loadError && <p className="text-sm font-medium text-[#C81E4C]" role="alert">{loadError}</p>}
            <button type="submit" disabled={!code.trim()} className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#C81E4C] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#AE1840] disabled:cursor-not-allowed disabled:bg-[#E5E0DD] disabled:text-[#9E9795]">Open <span aria-hidden="true">💌</span></button>
          </form>
        </motion.div>
      </div>
    )
  }

  if (revealedData) {
    return (
      <>
        {unlocked ? (
          <ApologyReveal data={revealedData} autoStart={!showHeartAnim && !showKeyAnim} />
        ) : showKeyAnim ? (
          <div className="min-h-screen w-full bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#FAF7F5]" />
        ) : (
          <LockedGate theirName={info?.recipientName} hint={info?.hint} pinLength={pinLength} error={pinError} shake={shake} value={enteredPin} onChange={handleEnteredPinChange} onSubmit={handleUnlock} isLoading={isUnlocking} />
        )}
        <AnimatePresence>
          {showHeartAnim && (
            <BirthdayTransition
              key="apology-heart-transition"
              label="Preparing your apology message"
              onNavigate={handleHeartAnimNavigate}
              onComplete={handleHeartAnimComplete}
            />
          )}
        </AnimatePresence>
        {showKeyAnim && <KeyToHeartUnlock key="apology-key-unlock" onUnlock={handleAnimationUnlock} />}
      </>
    )
  }

  return <LockedGate theirName={info?.recipientName} hint={info?.hint} pinLength={pinLength} error={pinError} shake={shake} value={enteredPin} onChange={handleEnteredPinChange} onSubmit={handleUnlock} isLoading={isUnlocking} />
}

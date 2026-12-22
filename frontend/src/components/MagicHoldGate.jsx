import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useTransform } from 'framer-motion'
import { playChime, playPop } from '../utils/sfx'
import { lockBodyScroll } from '../utils/scrollLock'

const HOLD_SECONDS = 1.5
const RADIUS = 78
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export default function MagicHoldGate({ onComplete, coupleName = '', partnerName = '' }) {
  const [progress, setProgress] = useState(0)
  const [isHolding, setIsHolding] = useState(false)
  const [isBursting, setIsBursting] = useState(false)
  const [showWave, setShowWave] = useState(false)

  const canvasRef = useRef(null)
  const buttonRef = useRef(null)
  const particlesRef = useRef([])
  const petalsRef = useRef([])
  const heartsRef = useRef([])
  const waveTimeRef = useRef(0)
  const motionProgress = useMotionValue(0)
  const dashOffset = useTransform(motionProgress, (p) => CIRCUMFERENCE - (p / 100) * CIRCUMFERENCE)

  const controlsRef = useRef(null)
  const doneRef = useRef(false)
  const holdingRef = useRef(false)
  const burstingRef = useRef(false)
  const handoffTimerRef = useRef(0)
  const waveTimerRef = useRef(0)

  useEffect(() => {
    const unlock = lockBodyScroll()
    window.scrollTo(0, 0)
    return unlock
  }, [])

  useMotionValueEvent(motionProgress, 'change', (value) => {
    const next = Math.round(value)
    setProgress((current) => (current === next ? current : next))
  })

  const spawnSparkle = useCallback((x, y, isBurst = false) => {
    const angle = Math.random() * Math.PI * 2
    const speed = isBurst ? Math.random() * 18 + 6 : Math.random() * 2 + 0.6
    particlesRef.current.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      size: isBurst ? Math.random() * 4.5 + 2 : Math.random() * 2.5 + 0.8,
      color: Math.random() > 0.35 ? '#ffd6e0' : Math.random() > 0.5 ? '#ff85a2' : '#ffdf8e',
      type: Math.random() > 0.75 ? 'star' : 'dot',
    })
  }, [])

  const getCenter = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (rect) return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    const canvas = canvasRef.current
    return {
      x: (canvas?.clientWidth || window.innerWidth) / 2,
      y: (canvas?.clientHeight || window.innerHeight) / 2,
    }
  }, [])

  const triggerBurst = useCallback(() => {
    burstingRef.current = true
    const { x, y } = getCenter()
    for (let i = 0; i < 180; i++) spawnSparkle(x, y, true)
  }, [getCenter, spawnSparkle])

  const finishHold = useCallback(() => {
    if (doneRef.current) return
    doneRef.current = true
    holdingRef.current = false
    setIsHolding(false)
    setIsBursting(true)
    setShowWave(true)
    playChime()
    triggerBurst()

    handoffTimerRef.current = window.setTimeout(onComplete, 1100)
    waveTimerRef.current = window.setTimeout(() => setShowWave(false), 1400)
  }, [onComplete, triggerBurst])

  const startHold = useCallback((event) => {
    if (doneRef.current || event.repeat) return
    event.preventDefault()
    if (event.pointerId !== undefined) {
      try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch { /* capture is optional */ }
    }

    controlsRef.current?.stop()
    holdingRef.current = true
    setIsHolding(true)
    playPop()

    const remaining = Math.max(0, 100 - motionProgress.get())
    controlsRef.current = animate(motionProgress, 100, {
      duration: Math.max(0.08, (remaining / 100) * HOLD_SECONDS),
      ease: 'linear',
      onComplete: finishHold,
    })
  }, [finishHold, motionProgress])

  const endHold = useCallback(() => {
    if (doneRef.current) return
    const current = motionProgress.get()
    controlsRef.current?.stop()
    holdingRef.current = false
    setIsHolding(false)

    if (current > 0) {
      controlsRef.current = animate(motionProgress, 0, {
        duration: Math.min(0.6, (current / 100) * 0.6),
        ease: 'easeOut',
      })
    }
  }, [motionProgress])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined

    let raf = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth
      const h = canvas.clientHeight || window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const initDecor = () => {
      const w = canvas.clientWidth || window.innerWidth
      const h = canvas.clientHeight || window.innerHeight
      petalsRef.current = Array.from({ length: 18 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        size: Math.random() * 10 + 7,
        vx: (Math.random() - 0.5) * 0.8,
        vy: Math.random() * 0.7 + 0.3,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.025,
        opacity: Math.random() * 0.55 + 0.25,
      }))
      heartsRef.current = Array.from({ length: 14 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        size: Math.random() * 14 + 8,
        vy: -(Math.random() * 0.4 + 0.15),
        opacity: Math.random() * 0.35 + 0.1,
      }))
    }
    initDecor()

    const drawStar = (x, y, r, color, alpha) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.globalAlpha = alpha
      ctx.fillStyle = color
      ctx.shadowBlur = 10
      ctx.shadowColor = color
      ctx.beginPath()
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2)
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(r * 0.2, r * 0.2, 0, r)
        ctx.quadraticCurveTo(-r * 0.2, r * 0.2, 0, 0)
      }
      ctx.fill()
      ctx.restore()
    }

    const drawPetal = (p) => {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.angle)
      ctx.globalAlpha = p.opacity
      const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, p.size)
      grad.addColorStop(0, '#ffb3c6')
      grad.addColorStop(1, '#c9184a')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(0, -p.size)
      ctx.bezierCurveTo(p.size, -p.size * 0.6, p.size * 0.8, p.size, 0, p.size)
      ctx.bezierCurveTo(-p.size * 0.8, p.size, -p.size, -p.size * 0.6, 0, -p.size)
      ctx.fill()
      ctx.restore()
    }

    const drawMiniHeart = (h) => {
      ctx.save()
      ctx.translate(h.x, h.y)
      ctx.globalAlpha = h.opacity
      ctx.fillStyle = '#ff85a2'
      ctx.beginPath()
      const s = h.size / 10
      ctx.moveTo(0, 3 * s)
      ctx.bezierCurveTo(0, 0, -5 * s, 0, -5 * s, 3 * s)
      ctx.bezierCurveTo(-5 * s, 6 * s, 0, 8.5 * s, 0, 10 * s)
      ctx.bezierCurveTo(0, 8.5 * s, 5 * s, 6 * s, 5 * s, 3 * s)
      ctx.bezierCurveTo(5 * s, 0, 0, 0, 0, 3 * s)
      ctx.fill()
      ctx.restore()
    }

    const drawSilkWaves = (w, cy, time, active) => {
      const configs = [
        { amp: active ? 42 : 26, freq: 0.008, speed: 0.045, width: 3.5, color: 'rgba(255,190,210,0.85)', blur: 22 },
        { amp: active ? 30 : 18, freq: 0.011, speed: -0.035, width: 2.2, color: 'rgba(255,117,151,0.65)', blur: 15 },
        { amp: active ? 52 : 34, freq: 0.006, speed: 0.025, width: 1.5, color: 'rgba(255,224,178,0.45)', blur: 12 },
        { amp: active ? 22 : 12, freq: 0.015, speed: 0.06, width: 1.2, color: 'rgba(255,158,181,0.55)', blur: 8 },
      ]

      configs.forEach((cfg, idx) => {
        ctx.beginPath()
        ctx.strokeStyle = cfg.color
        ctx.lineWidth = cfg.width
        ctx.shadowBlur = cfg.blur
        ctx.shadowColor = '#ff7597'
        for (let x = 0; x <= w; x += 4) {
          const dist = Math.abs(x - w / 2) / (w / 2)
          const env = Math.pow(dist, 0.75)
          const y =
            cy +
            Math.sin(x * cfg.freq + time * cfg.speed + idx * 1.4) * cfg.amp * env +
            Math.cos(x * 0.005 - time * 0.02 + idx) * cfg.amp * 0.35 * env
          if (x === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      })
      ctx.shadowBlur = 0
    }

    const loop = () => {
      const w = canvas.clientWidth || window.innerWidth
      const h = canvas.clientHeight || window.innerHeight
      const active = holdingRef.current || burstingRef.current
      ctx.clearRect(0, 0, w, h)
      waveTimeRef.current += 1

      heartsRef.current.forEach((ht) => {
        ht.y += ht.vy * (holdingRef.current ? 2.5 : 1)
        if (ht.y < -20) {
          ht.y = h + 20
          ht.x = Math.random() * w
        }
        drawMiniHeart(ht)
      })

      drawSilkWaves(w, h / 2, waveTimeRef.current, active)

      petalsRef.current.forEach((p) => {
        const speed = holdingRef.current ? 2.2 : 1
        p.x += p.vx * speed
        p.y += p.vy * speed
        p.angle += p.spin
        if (p.y > h + 20) {
          p.y = -20
          p.x = Math.random() * w
        }
        if (p.x > w + 20) p.x = -20
        if (p.x < -20) p.x = w + 20
        drawPetal(p)
      })

      if (holdingRef.current && !burstingRef.current) {
        const { x, y } = getCenter()
        const angle = Math.random() * Math.PI * 2
        spawnSparkle(x + Math.cos(angle) * 90, y + Math.sin(angle) * 90)
        if (Math.random() > 0.4) {
          const side = Math.random() > 0.5 ? 1 : -1
          particlesRef.current.push({
            x: x + side * 95,
            y: y + (Math.random() - 0.5) * 35,
            vx: side * (Math.random() * 6 + 2),
            vy: (Math.random() - 0.5) * 2,
            life: 1,
            size: Math.random() * 3 + 1.2,
            color: '#ffd6e0',
            type: 'star',
          })
        }
      }

      if (Math.random() > 0.65) {
        spawnSparkle(Math.random() * w, Math.random() * h)
      }

      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i]
        p.x += p.vx
        p.y += p.vy
        p.life -= burstingRef.current ? 0.012 : 0.018
        const alpha = Math.max(p.life, 0)
        if (p.type === 'star') {
          drawStar(p.x, p.y, p.size * 2.2, p.color, alpha)
        } else {
          ctx.globalAlpha = alpha
          ctx.fillStyle = p.color
          ctx.shadowBlur = 10
          ctx.shadowColor = p.color
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
          ctx.fill()
        }
        if (p.life <= 0) particlesRef.current.splice(i, 1)
      }

      ctx.globalAlpha = 1
      ctx.shadowBlur = 0
      raf = window.requestAnimationFrame(loop)
    }
    loop()

    return () => {
      window.removeEventListener('resize', resize)
      window.cancelAnimationFrame(raf)
    }
  }, [getCenter, spawnSparkle])

  useEffect(() => () => {
    controlsRef.current?.stop()
    window.clearTimeout(handoffTimerRef.current)
    window.clearTimeout(waveTimerRef.current)
  }, [])

  const title = coupleName && partnerName ? `${coupleName} & ${partnerName}` : 'our story'

  return (
    <div
      className="fixed inset-0 z-[100] flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden select-none"
      style={{ background: 'radial-gradient(circle at 50% 48%, #a61c4e 0%, #6d1033 42%, #2a0614 100%)', touchAction: 'none', overscrollBehavior: 'none', WebkitTouchCallout: 'none' }}
    >
      <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center" aria-hidden="true">
        {[1, 2, 3].map((ring) => (
          <motion.div
            key={ring}
            animate={{
              scale: isHolding ? [0.8, 3.2] : [0.9, 2.4],
              opacity: isHolding ? [0.55, 0] : [0.28, 0],
            }}
            transition={{
              duration: isHolding ? 1.8 : 3.6,
              repeat: Infinity,
              delay: ring * (isHolding ? 0.6 : 1.2),
              ease: 'easeOut',
            }}
            className="absolute h-44 w-44 rounded-full border border-pink-200/40 shadow-[0_0_25px_rgba(255,141,161,0.3)] sm:h-52 sm:w-52"
          />
        ))}
      </div>

      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-10 h-full w-full" />

      <AnimatePresence>
        {showWave && (
          <motion.div
            key="final-pink-burst"
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: 40, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            onAnimationComplete={() => setShowWave(false)}
            className="pointer-events-none absolute z-20 h-24 w-24 rounded-full sm:h-28 sm:w-28"
            style={{
              background: 'radial-gradient(circle, #fff3f6 0%, #ffd1dc 25%, #ff6b93 60%, #7d1139 85%, transparent 100%)',
            }}
          />
        )}
      </AnimatePresence>

      <motion.div
        animate={{ opacity: isBursting ? 0 : 1, y: isBursting ? -20 : 0 }}
        className="relative z-30 mb-8 px-4 text-center"
      >
        <h1
          className="text-3xl tracking-wide text-pink-100 drop-shadow-[0_2px_18px_rgba(255,150,180,0.45)] sm:text-4xl md:text-5xl"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          Hold to Reveal
          <br />
          Our Story
        </h1>
      </motion.div>

      <motion.div
        animate={isBursting ? { scale: 1.8, opacity: 0 } : isHolding ? { scale: 0.96 } : { scale: 1 }}
        transition={{ duration: 0.3 }}
        className="relative z-30 flex items-center justify-center"
      >
        <motion.button
          ref={buttonRef}
          type="button"
          aria-label={`Press and hold to unlock ${title}`}
          onPointerDown={startHold}
          onPointerUp={endHold}
          onPointerCancel={endHold}
          onPointerLeave={endHold}
          onKeyDown={(event) => {
            if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) startHold(event)
          }}
          onKeyUp={(event) => {
            if (event.key === ' ' || event.key === 'Enter') endHold(event)
          }}
          onContextMenu={(event) => event.preventDefault()}
          className="relative flex h-44 w-44 cursor-pointer items-center justify-center rounded-full focus:outline-none sm:h-48 sm:w-48"
          style={{ touchAction: 'none' }}
        >
          <div className="absolute inset-2 rounded-full border border-pink-200/40 bg-gradient-to-br from-pink-500/20 to-rose-950/60 shadow-[0_0_50px_rgba(255,130,170,0.55),inset_0_0_25px_rgba(255,190,210,0.3)] backdrop-blur-md" aria-hidden="true" />

          <motion.svg
            viewBox="0 0 192 192"
            className="absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_0_18px_rgba(255,205,150,0.85)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="magicHoldRing" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffe4b5" />
                <stop offset="50%" stopColor="#ffb6c1" />
                <stop offset="100%" stopColor="#ffdf8e" />
              </linearGradient>
            </defs>
            <g transform="rotate(-90 96 96)">
              <circle cx="96" cy="96" r={RADIUS} stroke="rgba(255,220,230,0.22)" strokeWidth="6" fill="transparent" />
              <motion.circle
                cx="96"
                cy="96"
                r={RADIUS}
                stroke="url(#magicHoldRing)"
                strokeWidth="6.5"
                fill="transparent"
                strokeDasharray={CIRCUMFERENCE}
                style={{ strokeDashoffset: dashOffset }}
                strokeLinecap="round"
              />
            </g>
          </motion.svg>

          <motion.span
            className="relative z-10 text-5xl leading-none drop-shadow-[0_0_25px_rgba(255,105,145,0.95)] sm:text-6xl"
            aria-hidden="true"
            animate={isHolding ? { scale: [1.1, 1.25, 1.1] } : { scale: [1, 1.08, 1] }}
            transition={{ duration: isHolding ? 0.6 : 1.6, repeat: Infinity }}
          >
            💗
          </motion.span>
        </motion.button>
      </motion.div>

      <motion.div
        animate={{ opacity: isBursting ? 0 : 1, y: isBursting ? 20 : 0 }}
        className="relative z-30 mt-8 text-center"
      >
        <div className="text-4xl font-bold tracking-wider text-pink-50 drop-shadow-[0_0_15px_rgba(255,160,185,0.6)] md:text-5xl">
          {progress}%
        </div>
        <p className="mt-1 text-sm tracking-widest text-pink-100/85 md:text-base">
          Press &amp; Hold to Unlock
        </p>
      </motion.div>

      <div className="pointer-events-none fixed bottom-5 left-5 right-5 z-30 hidden items-center justify-between sm:flex" aria-hidden="true">
        <div className="flex h-14 w-36 items-end rounded-xl border border-pink-200/25 bg-white/10 px-3 py-2 shadow-lg backdrop-blur-md">
          <span className="text-xs font-medium tracking-wide text-pink-100/90">First Encounter</span>
        </div>
        <div className="flex h-14 w-36 items-end justify-end rounded-xl border border-pink-200/25 bg-white/10 px-3 py-2 shadow-lg backdrop-blur-md">
          <span className="text-xs font-medium tracking-wide text-pink-100/90">Shared Dreams</span>
        </div>
      </div>
    </div>
  )
}

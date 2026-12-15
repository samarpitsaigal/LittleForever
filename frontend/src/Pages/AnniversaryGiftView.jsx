import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { assetUrl, getAnniversaryGift, unlockAnniversaryGift } from '../api/anniversary'
import { playChime, playClick, playTick } from '../utils/sfx'

function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
}

function LockedGate({ coupleName, partnerName, hint, pinLength, error, shake, value, onChange, onSubmit, isLoading }) {
  const title = coupleName && partnerName ? `${coupleName} & ${partnerName}` : 'Your anniversary surprise'
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#FAF7F5] px-6 py-16">
      <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-[#F3C9D4]/60 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-[#F7D9B8]/50 blur-3xl" />
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md rounded-3xl border border-white/70 bg-white/85 p-8 text-center shadow-xl backdrop-blur-sm sm:p-10"
      >
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#FBE8ED] text-[#C81E4C]">
          <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 21s-6.7-4.35-9.33-8.36C.95 9.99 1.52 7.1 3.6 5.2A5.2 5.2 0 0 1 12 6.24 5.2 5.2 0 0 1 20.4 5.2c2.08 1.9 2.65 4.79.93 7.44C18.7 16.65 12 21 12 21Z" />
          </svg>
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.3em] text-[#A61731]">Anniversary gift locked</p>
        <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-[#1E1E1E]">A surprise for {title}</h1>
        <p className="mt-2.5 text-sm text-[#6E6365]">Enter the secret pass to open this anniversary gift.</p>

        <form onSubmit={onSubmit} className="mt-7">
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
            className="w-full rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-center text-lg font-semibold tracking-[0.5em] text-[#1E1E1E] placeholder-[#C9BFBF] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
          />
          <p className="mt-2 text-right text-xs font-medium tabular-nums text-[#8E8583]">{value.length}/{pinLength} digits</p>
          {hint && <p className="mt-3 text-xs text-[#8E8583]">Hint: <span className="font-medium text-[#6E6365]">{hint}</span></p>}
          {error && <p className="mt-3 text-sm font-medium text-[#C81E4C]" role="alert">{error}</p>}
          <button
            type="submit"
            disabled={isLoading || value.length !== pinLength}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C81E4C] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#AE1840] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#E5E0DD] disabled:text-[#9E9795]"
          >
            {isLoading ? 'Unlocking...' : 'Unlock the gift'} {!isLoading && <span aria-hidden="true">♥</span>}
          </button>
        </form>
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

function GiftReveal({ data }) {
  const [isPlaying, setIsPlaying] = useState(false)
  const audioRef = useRef(null)
  const voiceSrc = assetUrl(data.voiceNote?.url)
  const memories = (data.memories || []).map((m) => ({ ...m, src: assetUrl(m.url) }))
  const beforeSrc = assetUrl(data.beforePhoto?.url)
  const afterSrc = assetUrl(data.afterPhoto?.url)
  const heading = data.coupleName && data.partnerName ? `${data.coupleName} & ${data.partnerName}` : 'Your love story'

  const togglePlay = () => {
    playClick()
    const el = audioRef.current
    if (!el) return
    if (el.paused) { el.play().then(() => setIsPlaying(true)).catch(() => {}) } else { el.pause(); setIsPlaying(false) }
  }

  return (
    <div className="min-h-screen w-full bg-[#FAF7F5] text-[#1E1E1E]">
      <div className="mx-auto max-w-5xl px-6 py-10 sm:px-10 sm:py-14">
        <div className="relative overflow-hidden rounded-[2rem] border border-[#ECDADD] bg-gradient-to-b from-[#FBECEF] via-[#FFF8F9] to-white p-8 sm:p-12 shadow-[0_30px_80px_-40px_rgba(120,50,70,0.45)]">
          <div className="pointer-events-none absolute -left-10 top-10 h-40 w-40 rounded-full bg-white/50 blur-2xl" />
          <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-[#F3C9D4]/40 blur-3xl" />
          <p className="relative text-xs font-semibold uppercase tracking-[0.35em] text-[#A61731]">Happy Anniversary</p>
          <h1 className="relative mt-4 font-serif text-4xl font-bold tracking-tight text-[#5A2D3A] sm:text-6xl">{heading}</h1>
          <p className="relative mt-4 max-w-2xl text-base text-[#6E6365] sm:text-lg">
            {data.yearsTogether ? `${data.yearsTogether} beautiful years together` : 'A love worth celebrating'}
            {data.anniversaryDate ? ` • ${data.anniversaryDate}` : ''}
          </p>
          {data.title && <p className="relative mt-3 font-serif text-2xl italic text-[#A03A58]">“{data.title}”</p>}
        </div>

        {(beforeSrc || afterSrc) && (
          <section className="mt-10">
            <h2 className="mb-4 font-serif text-3xl font-bold text-[#5A2D3A]">Then & now</h2>
            <BeforeAfter beforeSrc={beforeSrc} afterSrc={afterSrc} />
          </section>
        )}

        {memories.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 font-serif text-3xl font-bold text-[#5A2D3A]">Our memories</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {memories.map((m, i) => (
                <motion.div key={m.url + i} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.35, delay: i * 0.03 }} className="aspect-square overflow-hidden rounded-2xl border border-white bg-[#F8F1F3] shadow-sm">
                  <img src={m.src} alt={m.filename || `Memory ${i + 1}`} className="h-full w-full object-cover" />
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {(data.reasons || []).length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 font-serif text-3xl font-bold text-[#5A2D3A]">5 reasons I still choose you</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {data.reasons.map((reason, i) => (
                <div key={i} className="flex items-start gap-3 rounded-2xl border border-[#ECDADD] bg-white px-4 py-4 shadow-sm">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FBE8ED] text-sm font-semibold text-[#C81E4C]">{i + 1}</span>
                  <p className="font-serif text-lg italic text-[#4A2F38]">{reason}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {data.loveNote && (
          <section className="mt-12">
            <h2 className="mb-4 font-serif text-3xl font-bold text-[#5A2D3A]">A little love note</h2>
            <div className="rounded-3xl border border-[#ECDADD] bg-white p-6 sm:p-8 shadow-sm">
              <p className="whitespace-pre-wrap font-serif text-xl italic leading-8 text-[#4A2F38]">{data.loveNote}</p>
            </div>
          </section>
        )}

        {voiceSrc && (
          <section className="mt-12">
            <h2 className="mb-4 font-serif text-3xl font-bold text-[#5A2D3A]">A voice note for you</h2>
            <div className="flex items-center gap-4 rounded-3xl border border-[#ECDADD] bg-gradient-to-r from-[#FFF8FA] to-[#FFF3F5] p-5 sm:p-6 shadow-sm">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#C81E4C] text-white shadow transition hover:bg-[#B01840] active:scale-95"
                aria-label={isPlaying ? 'Pause voice note' : 'Play voice note'}
              >
                {isPlaying ? (
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="3" height="14" rx="1" /><rect x="13" y="5" width="3" height="14" rx="1" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10-6.5L8 5.5Z" /></svg>
                )}
              </button>
              <div>
                <p className="font-semibold text-[#5A2D3A]">{isPlaying ? 'Playing...' : 'Press play to listen'}</p>
                <p className="text-sm text-[#8A6A72]">{data.voiceNote?.durationSeconds ? formatDuration(data.voiceNote.durationSeconds) : 'Voice message'}</p>
              </div>
              <audio ref={audioRef} src={voiceSrc} className="hidden" onEnded={() => setIsPlaying(false)} onPause={() => setIsPlaying(false)} onPlay={() => setIsPlaying(true)} />
            </div>
          </section>
        )}

        <p className="mt-14 text-center font-serif text-xl italic text-[#A03A58]">Made with love, just for you.</p>
      </div>
    </div>
  )
}

export default function AnniversaryGiftView() {
  const { slug } = useParams()
  const navigate = useNavigate()

  const [code, setCode] = useState('')
  const [lookup, setLookup] = useState({ slug: null, info: null, error: '' })
  const [enteredPin, setEnteredPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [shake, setShake] = useState(false)
  const [isUnlocking, setIsUnlocking] = useState(false)
  const [revealedData, setRevealedData] = useState(null)

  const info = lookup.slug === slug ? lookup.info : null
  const loadError = lookup.slug === slug ? lookup.error : ''
  const isLoading = Boolean(slug) && lookup.slug !== slug
  const pinLength = info?.pinLength ?? 4

  useEffect(() => {
    if (!slug) return undefined
    let active = true
    getAnniversaryGift(slug)
      .then((gift) => { if (active) setLookup({ slug, info: gift, error: '' }) })
      .catch((err) => { if (active) setLookup({ slug, info: null, error: err.message || 'This gift could not be found.' }) })
    return () => { active = false }
  }, [slug])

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
      playChime()
      setRevealedData(gift)
      setPinError('')
    } catch (err) {
      setPinError(err.message || 'Oops! That pass is not right. Please try again.')
      setShake(true)
      window.setTimeout(() => setShake(false), 500)
    } finally {
      setIsUnlocking(false)
    }
  }

  if (isLoading) {
    return (
      <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#FAF7F5] px-6">
        <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-[#F3C9D4]/60 blur-3xl" />
        <motion.p className="relative text-sm font-medium text-[#7A3B4A]" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}>
          Fetching your gift...
        </motion.p>
      </div>
    )
  }

  if (!slug || loadError) {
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

  if (revealedData) return <GiftReveal data={revealedData} />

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

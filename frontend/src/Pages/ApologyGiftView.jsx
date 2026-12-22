import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { assetUrl, getApologyGift, unlockApologyGift } from '../api/apology'
import KeyToHeartUnlock from '../components/KeyToHeartUnlock'
import { playChime, playClick, playTick } from '../utils/sfx'

function LockedGate({ theirName, hint, pinLength, error, shake, value, onChange, onSubmit, isLoading }) {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#FAF7F5] px-6 py-16">
      <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-[#F3C9D4]/60 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-[#F7D9B8]/50 blur-3xl" />
      <motion.div initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="relative w-full max-w-md rounded-3xl border border-white/70 bg-white/85 p-8 text-center shadow-xl backdrop-blur-sm sm:p-10">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#FBE8ED] text-3xl">💌</div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.3em] text-[#A61731]">A message locked for you</p>
        <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-[#1E1E1E]">Someone has something to say</h1>
        <p className="mt-2.5 text-sm text-[#6E6365]">Hi <span className="font-semibold text-[#A61731]">{theirName || 'there'}</span> — enter the secret pass to open it.</p>
        <form onSubmit={onSubmit} className="mt-7">
          <motion.input autoFocus type="password" inputMode="numeric" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} maxLength={pinLength} placeholder={'•'.repeat(pinLength)} animate={shake ? { x: [0, -10, 10, -8, 8, -4, 4, 0] } : { x: 0 }} transition={{ duration: 0.4 }} className="w-full rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-center text-lg font-semibold tracking-[0.5em] text-[#1E1E1E] placeholder-[#C9BFBF] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white" />
          <p className="mt-2 text-right text-xs font-medium tabular-nums text-[#8E8583]">{value.length}/{pinLength} digits</p>
          {hint && <p className="mt-3 text-xs text-[#8E8583]">Hint: <span className="font-medium text-[#6E6365]">{hint}</span></p>}
          {error && <p className="mt-3 text-sm font-medium text-[#C81E4C]" role="alert">{error}</p>}
          <button type="submit" disabled={isLoading || value.length !== pinLength} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C81E4C] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#AE1840] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#E5E0DD] disabled:text-[#9E9795]">{isLoading ? 'Opening...' : 'Open the message'} {!isLoading && <span aria-hidden="true">💌</span>}</button>
        </form>
      </motion.div>
    </div>
  )
}

const MOOD_LABEL = { sorry: 'Truly sorry', miss: 'I miss you', regret: 'I messed up', care: 'I still care' }
const MOOD_EMOJI = { sorry: '🥺', miss: '💭', regret: '😔', care: '🤍' }

function ApologyReveal({ data }) {
  const photos = (data.photos || []).map((p) => ({ ...p, src: assetUrl(p.url) })).filter((p) => p.src)
  const [activePhoto, setActivePhoto] = useState(null)

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-gradient-to-b from-[#F9EEF0] via-[#FAF7F5] to-[#F6ECE8]">
      <div className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-[#F3C9D4]/50 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 top-[35%] h-72 w-72 rounded-full bg-[#F7DCC8]/40 blur-3xl" />

      <main className="relative mx-auto w-full max-w-3xl px-5 pb-20 pt-14 sm:px-8 sm:pt-20">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-[#A61731]">A message for you</p>
          <h1 className="mt-4 font-serif text-4xl font-bold tracking-tight text-[#1E1E1E] sm:text-5xl">Hi {data.recipientName || 'there'},</h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#6E6365] sm:text-lg">
            {data.senderName ? <span className="font-semibold text-[#A03A58]">{data.senderName}</span> : 'Someone'} has something honest to tell you.
          </p>
          {data.mood && MOOD_LABEL[data.mood] && (
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#EBCFD7] bg-white/80 px-4 py-2 text-sm font-medium text-[#7A4355] shadow-sm">
              <span aria-hidden="true">{MOOD_EMOJI[data.mood]}</span>
              <span>{MOOD_LABEL[data.mood]}</span>
            </div>
          )}
        </motion.div>

        {data.whatHappened && (
          <motion.section initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.6 }} className="mt-12 rounded-3xl border border-[#ECD7DD] bg-white/75 px-6 py-7 shadow-[0_10px_30px_-18px_rgba(120,50,70,0.25)] backdrop-blur-sm sm:px-8">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#B35A72]">What happened</p>
            <p className="mt-4 text-base leading-relaxed text-[#4A3A3E] sm:text-lg">{data.whatHappened}</p>
          </motion.section>
        )}

        <motion.section initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.6 }} className="mt-8 rounded-3xl border border-[#ECD7DD] bg-[#FFF9FA] px-6 py-8 shadow-[0_10px_30px_-18px_rgba(120,50,70,0.25)] sm:px-10 sm:py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#B35A72]">From the heart</p>
          <p className="mt-5 whitespace-pre-line font-serif text-lg leading-9 text-[#3F2F34] sm:text-[1.35rem] sm:leading-10">{data.apologyLetter}</p>
          <p className="mt-8 text-right font-serif text-xl italic text-[#A03A58]">— {data.senderName || 'Me'}</p>
        </motion.section>

        {Array.isArray(data.promises) && data.promises.length > 0 && (
          <motion.section initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.6 }} className="mt-8">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#B35A72]">Promises going forward</p>
            <div className="mt-5 grid gap-3">
              {data.promises.map((p, i) => (
                <motion.div key={i} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.45, delay: i * 0.06 }} className="flex items-start gap-3 rounded-2xl border border-[#ECDADD] bg-white/80 px-4 py-4 shadow-sm">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FBE8ED] text-sm text-[#C81E4C]">🤍</span>
                  <p className="text-sm leading-relaxed text-[#4A3A3E] sm:text-base">{p}</p>
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}

        {photos.length > 0 && (
          <motion.section initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.6 }} className="mt-10">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#B35A72]">A memory worth holding on to</p>
            <div className={`mt-5 grid gap-4 ${photos.length === 1 ? 'grid-cols-1' : photos.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
              {photos.map((photo, i) => (
                <motion.button key={i} type="button" onClick={() => setActivePhoto(i)} whileHover={{ y: -4 }} className="group overflow-hidden rounded-2xl border border-[#ECD7DD] bg-white p-2 shadow-[0_10px_24px_-14px_rgba(120,50,70,0.35)]">
                  <img src={photo.src} alt={photo.filename || `Memory ${i + 1}`} className="aspect-[4/5] w-full rounded-xl object-cover transition duration-500 group-hover:scale-[1.02]" loading="lazy" />
                </motion.button>
              ))}
            </div>
          </motion.section>
        )}

        {data.closingLine && (
          <motion.p initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="mx-auto mt-12 max-w-xl text-center font-serif text-xl italic leading-relaxed text-[#7A4355] sm:text-2xl">
            “{data.closingLine}”
          </motion.p>
        )}

        <p className="mt-14 text-center text-xs tracking-wide text-[#A49397]">Made with love on LittleForever</p>
      </main>

      <AnimatePresence>
        {activePhoto !== null && photos[activePhoto] && (
          <motion.div className="fixed inset-0 z-[60] flex items-center justify-center bg-[rgba(30,16,20,0.72)] p-4 backdrop-blur-md sm:p-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setActivePhoto(null)} role="dialog" aria-modal="true">
            <motion.div className="relative w-full max-w-[min(90vw,760px)] rounded-sm bg-white p-3 pb-5 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.65)] sm:p-4 sm:pb-7" initial={{ y: 24, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 16, scale: 0.97, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
              <img src={photos[activePhoto].src} alt={photos[activePhoto].filename || 'Memory'} className="block max-h-[72vh] w-full rounded-[2px] object-contain bg-[#FAF7F7]" />
            </motion.div>
            <button type="button" onClick={() => setActivePhoto(null)} aria-label="Close" className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-xl font-medium text-[#5A2D3A] shadow-lg">×</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function ApologyGiftView() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [lookup, setLookup] = useState({ slug: null, info: null, error: '' })
  const [enteredPin, setEnteredPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [shake, setShake] = useState(false)
  const [isUnlocking, setIsUnlocking] = useState(false)
  const [revealedData, setRevealedData] = useState(null)
  const [celebrating, setCelebrating] = useState(false)
  const [unlocked, setUnlocked] = useState(false)

  const info = lookup.slug === slug ? lookup.info : null
  const loadError = lookup.slug === slug ? lookup.error : ''
  const isLoading = Boolean(slug) && lookup.slug !== slug
  const pinLength = info?.pinLength ?? 4

  useEffect(() => {
    if (!slug) return undefined
    let active = true
    getApologyGift(slug)
      .then((gift) => { if (active) setLookup({ slug, info: gift, error: '' }) })
      .catch((err) => { if (active) setLookup({ slug, info: null, error: err.message || 'This gift could not be found.' }) })
    return () => { active = false }
  }, [slug])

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
      try { playChime() } catch { /* ignore audio errors */ }
      setRevealedData(gift)
      setCelebrating(true)
    } catch (err) {
      setPinError(err?.message || 'Incorrect pass. Please try again.')
      setShake(true); window.setTimeout(() => setShake(false), 500)
    } finally {
      setIsUnlocking(false)
    }
  }

  const handleAnimationUnlock = useCallback(() => {
    playChime()
    setUnlocked(true)
    // allow the reveal to paint before removing the overlay
    window.setTimeout(() => setCelebrating(false), 150)
  }, [])

  if (isLoading) {
    return (
      <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#FAF7F5] px-6">
        <motion.p className="text-sm font-medium text-[#7A3B4A]" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}>Fetching your message...</motion.p>
      </div>
    )
  }

  if (!slug || loadError) {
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
        {unlocked ? <ApologyReveal data={revealedData} /> : (
          <LockedGate theirName={info?.recipientName} hint={info?.hint} pinLength={pinLength} error={pinError} shake={shake} value={enteredPin} onChange={handleEnteredPinChange} onSubmit={handleUnlock} isLoading={isUnlocking} />
        )}
        <AnimatePresence>
          {celebrating && <KeyToHeartUnlock key="apology-key-unlock" onUnlock={handleAnimationUnlock} />}
        </AnimatePresence>
      </>
    )
  }

  return <LockedGate theirName={info?.recipientName} hint={info?.hint} pinLength={pinLength} error={pinError} shake={shake} value={enteredPin} onChange={handleEnteredPinChange} onSubmit={handleUnlock} isLoading={isUnlocking} />
}

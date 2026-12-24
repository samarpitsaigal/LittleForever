import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { createApologyGift, uploadApologyPhotos } from '../api/apology'
import { useNavigationGuard } from '../components/navigationGuardContext'
import SealLoader from '../components/SealLoader'
import { playChime, playClick, playPop, playTick } from '../utils/sfx'

const STEPS = [
  { num: '01', label: 'Who it\'s for' },
  { num: '02', label: 'What happened' },
  { num: '03', label: 'Your apology' },
  { num: '04', label: 'Your promises' },
  { num: '05', label: 'A memory' },
  { num: '06', label: 'Lock it' },
]

const STEP_META = {
  1: { heading: 'Who do you want to say sorry to?', sub: 'A small step that means a lot.' },
  2: { heading: 'What happened?', sub: 'A little context helps them feel heard. (optional)' },
  3: { heading: 'Say it from the heart', sub: 'Write the apology they deserve to read.' },
  4: { heading: 'Make it right', sub: 'A few promises to show you mean it.' },
  5: { heading: 'Add a memory', sub: 'A photo that reminds you both of better days. (optional)' },
  6: { heading: 'Lock the gift', sub: 'Set a secret pass so only they can open it.' },
}

const MOODS = [
  { id: 'sorry', label: 'Truly sorry', emoji: '🥺' },
  { id: 'miss', label: 'I miss you', emoji: '💭' },
  { id: 'regret', label: 'I messed up', emoji: '😔' },
  { id: 'care', label: 'I still care', emoji: '🤍' },
]

const PROMISE_SUGGESTIONS = [
  'I will listen before I react',
  'I will be more thoughtful with my words',
  'I will make time for us',
  'I will not repeat the same mistake',
  'I will be honest and open with you',
  'I will show you, not just say it',
]

const WHAT_HAPPENED_SUGGESTIONS = [
  'I said something careless and it hurt you, and I keep replaying that moment.',
  'I let my emotions get the better of me and didn’t listen the way I should have.',
  'I made a mistake, and I know it made you feel unheard and let down.',
]

const LETTER_SUGGESTIONS = [
  `I know I hurt you, and I am truly sorry for it. You mean so much to me, and the last thing I ever wanted was to make you feel this way. I have been thinking about what happened, and I understand why it upset you. I can't undo it, but I can promise to do better. I hope you can forgive me when you're ready.`,
  `I'm sorry. Not just because things feel wrong right now, but because I know I let you down. You deserve better than that moment, and I want to be better for you. Thank you for being in my life — I don't take you for granted. Please give me a chance to make it right.`,
]

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Could not read image'))
    reader.readAsDataURL(file)
  })
}

const getDraftKey = (locationKey) => `apology_draft_v1_${locationKey || 'default'}`
const loadDraft = (draftKey) => {
  if (typeof window === 'undefined') return null
  try { return JSON.parse(localStorage.getItem(draftKey) || 'null') } catch { return null }
}

function FieldLabel({ htmlFor, children }) {
  return (
    <label htmlFor={htmlFor} className="absolute top-0 left-0 inline-block rounded-t-lg border border-b-0 border-[#E5DFDB] bg-[#F2EDE9] px-3 py-1 text-xs font-medium text-[#C81E4C]">
      {children}
    </label>
  )
}

export default function Apology() {
  const navigate = useNavigate()
  const location = useLocation()
  const draftKey = getDraftKey(location.key)
  const [initialDraft] = useState(() => loadDraft(draftKey))
  const [step, setStep] = useState(() => {
    const n = Number(initialDraft?.step)
    return n >= 1 && n <= 6 ? n : 1
  })
  const [form, setForm] = useState(() => {
    const f = initialDraft?.form || {}
    const promises = Array.isArray(f.promises) && f.promises.length
      ? f.promises.slice(0, 5).map((p) => String(p ?? '').slice(0, 100))
      : ['', '', '', '', '']
    return {
      recipientName: String(f.recipientName ?? ''),
      senderName: String(f.senderName ?? ''),
      mood: String(f.mood ?? ''),
      whatHappened: String(f.whatHappened ?? '').slice(0, 160),
      apologyLetter: String(f.apologyLetter ?? '').slice(0, 2000),
      promises,
      closingLine: String(f.closingLine ?? '').slice(0, 140),
    }
  })
  const [photos, setPhotos] = useState([]) // {id, name, url, file}
  const [pin, setPin] = useState('')
  const [pinLength, setPinLength] = useState(() => {
    const len = Number(initialDraft?.pinLength); return len === 4 || len === 6 ? len : 4
  })
  const [pinHint, setPinHint] = useState(() => typeof initialDraft?.pinHint === 'string' ? initialDraft.pinHint.slice(0, 60) : '')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [suggestionNotice, setSuggestionNotice] = useState('')
  const [sealOpen, setSealOpen] = useState(false)
  const [sealProgress, setSealProgress] = useState(0)
  const [sealDone, setSealDone] = useState(false)
  const sealTimersRef = useRef([])

  useEffect(() => () => {
    sealTimersRef.current.forEach((id) => {
      window.clearTimeout(id)
      window.clearInterval(id)
    })
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try { localStorage.setItem(draftKey, JSON.stringify({ step, form, pinLength, pinHint })) } catch { /* ignore */ }
  }, [step, form, pinLength, pinHint, draftKey])

  const formTopRef = useRef(null)
  const previousStepRef = useRef(step)
  useEffect(() => {
    if (previousStepRef.current === step) return
    previousStepRef.current = step
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches) {
      formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [step])

  const navigationGuard = useNavigationGuard()
  const hasUnsavedChanges = useMemo(() => Boolean(
    form.recipientName.trim() || form.senderName.trim() || form.mood || form.whatHappened.trim() ||
    form.apologyLetter.trim() || form.promises.some((p) => p.trim()) || form.closingLine.trim() ||
    photos.length || pin || pinHint
  ), [form, photos.length, pin, pinHint])

  useEffect(() => {
    if (!navigationGuard) return undefined
    navigationGuard.register(hasUnsavedChanges, 'You have started filling in an apology gift. Leaving now will take you to another page.')
    return () => navigationGuard.register(false, '')
  }, [navigationGuard, hasUnsavedChanges])

  const meta = STEP_META[step] || STEP_META[1]
  const onChange = (key) => (e) => { playTick(); setForm((p) => ({ ...p, [key]: e.target.value })) }

  const handlePromiseChange = (index, value) => {
    playTick(); setSuggestionNotice('')
    setForm((p) => ({ ...p, promises: p.promises.map((v, i) => (i === index ? value.slice(0, 100) : v)) }))
  }
  const addPromise = () => { if (form.promises.length >= 5) return; playPop(); setForm((p) => ({ ...p, promises: [...p.promises, ''] })) }
  const removePromise = (index) => {
    playClick(); setSuggestionNotice('')
    setForm((p) => ({ ...p, promises: p.promises.length === 1 ? p.promises : p.promises.filter((_, i) => i !== index) }))
  }
  const handlePromiseSuggestion = (text) => {
    const emptyIndex = form.promises.findIndex((p) => !p.trim())
    if (emptyIndex === -1) { setSuggestionNotice('All promise boxes are filled. Clear one to add a suggestion.'); return }
    playPop(); setSuggestionNotice('')
    setForm((p) => ({ ...p, promises: p.promises.map((v, i) => (i === emptyIndex ? text : v)) }))
  }

  const onPhotos = async (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    const next = []
    for (const file of files.slice(0, 8 - photos.length)) {
      const url = await fileToDataUrl(file)
      next.push({ id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`, name: file.name, url, file })
    }
    setPhotos((prev) => [...prev, ...next].slice(0, 8))
    if (next.length) playPop()
    e.target.value = ''
  }
  const removePhoto = (id) => { playClick(); setPhotos((prev) => prev.filter((p) => p.id !== id)) }

  const handlePinChange = (value) => { playTick(); setPin(value.replace(/\D/g, '').slice(0, pinLength)) }
  const handlePinLengthChange = (len) => { playClick(); setPinLength(len); setPin((prev) => prev.slice(0, len)) }

  const isStep1Valid = form.recipientName.trim().length > 0 && form.senderName.trim().length > 0
  const isStep3Valid = form.apologyLetter.trim().length > 0
  const isStep4Valid = form.promises.some((p) => p.trim().length > 0)
  const isStep6Valid = pin.length === pinLength
  const canContinue = (step === 1 && isStep1Valid) || step === 2 || (step === 3 && isStep3Valid) || (step === 4 && isStep4Valid) || step === 5 || (step === 6 && isStep6Valid)

  const lockGift = async () => {
    setIsSaving(true); setSaveError('')
    setSealDone(false)
    setSealProgress(4)
    setSealOpen(true)
    const progressTimer = window.setInterval(() => {
      setSealProgress((prev) => (prev < 88 ? Math.min(88, prev + 3) : prev))
    }, 140)
    sealTimersRef.current.push(progressTimer)

    try {
      let uploadedPhotos = []
      if (photos.length) {
        const uploaded = await uploadApologyPhotos(photos.map((p) => p.file))
        uploadedPhotos = uploaded.map((p) => ({ url: p.url, filename: p.filename }))
      }
      const gift = await createApologyGift({
        recipientName: form.recipientName.trim(),
        senderName: form.senderName.trim(),
        mood: form.mood,
        whatHappened: form.whatHappened.trim(),
        apologyLetter: form.apologyLetter.trim(),
        promises: form.promises.map((p) => p.trim()).filter(Boolean),
        photos: uploadedPhotos,
        closingLine: form.closingLine.trim(),
        pin,
        pinLength,
        pinHint: pinHint.trim(),
      })
      window.clearInterval(progressTimer)
      setSealProgress(100)
      setSealDone(true)
      try { localStorage.removeItem(draftKey) } catch { /* ignore */ }
      playChime()
      const navTimer = window.setTimeout(() => {
        navigate(`/apology/gift/${gift.slug}`, { state: { owner: true } })
      }, 1100)
      sealTimersRef.current.push(navTimer)
    } catch (err) {
      window.clearInterval(progressTimer)
      setSealOpen(false)
      setSealDone(false)
      setSealProgress(0)
      setIsSaving(false)
      setSaveError(err.message || 'Something went wrong. Please try again.')
    }
  }

  const next = () => {
    if (step < 6) { playClick(); setSaveError(''); setSuggestionNotice(''); setStep((s) => s + 1) }
    else if (step === 6 && !isSaving) { playClick(); lockGift() }
  }
  const back = () => { if (step > 1) { playClick(); setSaveError(''); setSuggestionNotice(''); setStep((s) => s - 1) } }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 font-sans">
      <aside className="lg:col-span-5 relative bg-gradient-to-br from-[#F3C6D2] via-[#F7E5E8] to-[#FDF5F0] p-8 sm:p-12 lg:p-16 flex flex-col justify-between overflow-hidden min-h-[400px] lg:min-h-screen">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -left-24 -top-10 h-72 w-72 rounded-full bg-[#EBA9BC]/25 blur-3xl" />
          <div className="absolute -right-20 bottom-[6%] h-80 w-80 rounded-full bg-[#E9C2A6]/20 blur-3xl" />
          <div className="absolute left-[36%] top-[56%] h-52 w-52 rounded-full bg-[#D8B6D8]/15 blur-3xl" />

          <span className="absolute right-[6%] top-[26%] -rotate-[10deg] select-none font-serif text-[7rem] italic leading-none tracking-tight text-[#B34A6A]/[0.11] sm:text-[8.5rem]">
            sorry
          </span>
          <svg className="absolute right-[8%] top-[47%] h-10 w-40 -rotate-[10deg] text-[#B34A6A]/[0.13]" viewBox="0 0 160 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 22c40-12 96-14 148-7" />
          </svg>

          <span className="absolute right-[12%] bottom-[18%] -rotate-[8deg] select-none font-serif text-[5rem] italic leading-none tracking-tight text-[#B34A6A]/[0.08] sm:text-[6.5rem]">
            sorry
          </span>
          <svg className="absolute right-[14%] bottom-[26%] h-8 w-32 -rotate-[8deg] text-[#B34A6A]/[0.09]" viewBox="0 0 128 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M5 17c34-10 78-12 118-6" />
          </svg>

          <svg className="absolute left-[16%] top-[38%] h-5 w-5 text-[#B34A6A]/20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2c.6 5.5 3.5 8.4 9 9-5.5.6-8.4 3.5-9 9-.6-5.5-3.5-8.4-9-9 5.5-.6 8.4-3.5 9-9Z" />
          </svg>
          <svg className="absolute right-[22%] top-[24%] h-3.5 w-3.5 text-[#B34A6A]/20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2c.6 5.5 3.5 8.4 9 9-5.5.6-8.4 3.5-9 9-.6-5.5-3.5-8.4-9-9 5.5-.6 8.4-3.5 9-9Z" />
          </svg>
          <svg className="absolute left-[28%] bottom-[26%] h-4 w-4 text-[#B34A6A]/20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2c.6 5.5 3.5 8.4 9 9-5.5.6-8.4 3.5-9 9-.6-5.5-3.5-8.4-9-9 5.5-.6 8.4-3.5 9-9Z" />
          </svg>
        </div>

        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#C81E4C] via-[#D85A78] to-[#E36F8C] py-1 pl-1 pr-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-white shadow-[0_6px_18px_-8px_rgba(168,23,49,0.7)] ring-1 ring-white/50">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2.5" />
                <path d="m3.5 7 8.5 5.6L20.5 7" />
                <path d="M12 13.2c.85-.85 2.2-.6 2.65.45.35.8-.2 1.65-1 2.25L12 17.1l-1.65-1.2c-.8-.6-1.35-1.45-1-2.25.45-1.05 1.8-1.3 2.65-.45Z" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <span>Apology</span>
          </div>

          <div className="mt-8 flex items-baseline gap-1.5">
            <span className="font-serif text-7xl sm:text-8xl font-bold tracking-tight text-[#A61731] leading-none">{String(step).padStart(2, '0')}</span>
            <span className="text-sm font-medium text-[#8C7B7E]">/ 06</span>
          </div>

          <h1 className="mt-5 font-serif text-3xl sm:text-4xl font-bold text-[#1E1E1E] tracking-tight">{meta.heading}</h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#6E6365]">{meta.sub}</p>
        </div>

        <nav aria-label="Progress" className="relative z-10 mt-12 pt-4">
          <ul className="divide-y divide-[#E7D8DA]">
            {STEPS.map((s, idx) => {
              const n = idx + 1
              const active = n === step
              return (
                <li key={s.num} className="py-3 flex items-center gap-4 text-xs sm:text-sm">
                  <span className={`font-semibold tracking-wider ${active ? 'text-[#A61731]' : 'text-[#B5A9AB]'}`}>{s.num}</span>
                  <span className={active ? 'font-semibold text-[#1E1E1E]' : 'font-normal text-[#A89D9F]'}>{s.label}</span>
                </li>
              )
            })}
          </ul>
        </nav>
      </aside>

      <main className="lg:col-span-7 flex flex-col justify-between px-8 pb-6 pt-6 sm:px-16 sm:pt-8 lg:py-12 bg-[#FAF7F5]">
        <div ref={formTopRef} className="max-w-2xl w-full scroll-mt-20 pt-2 lg:scroll-mt-4">
          <AnimatePresence mode="wait" initial={false}>
            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }} className="max-w-lg space-y-6">
                <div className="relative pt-5">
                  <FieldLabel htmlFor="recipientName">Their name</FieldLabel>
                  <input id="recipientName" type="text" value={form.recipientName} onChange={onChange('recipientName')} placeholder="e.g. Ishita" className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white" />
                </div>
                <div className="relative pt-5">
                  <FieldLabel htmlFor="senderName">Your name</FieldLabel>
                  <input id="senderName" type="text" value={form.senderName} onChange={onChange('senderName')} placeholder="e.g. Samarpit" className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white" />
                </div>
                <div>
                  <p className="mb-3 text-sm font-medium text-[#6E6365]">Pick a mood <span className="font-normal text-[#8E8583]">(optional)</span></p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {MOODS.map((m) => {
                      const active = form.mood === m.id
                      return (
                        <button key={m.id} type="button" onClick={() => { playPop(); setForm((p) => ({ ...p, mood: active ? '' : m.id })) }} className={`rounded-2xl border px-3 py-4 text-center transition-all ${active ? 'border-[#C81E4C] bg-[#FFF5F7] shadow-sm ring-2 ring-[#F3C9D4]' : 'border-[#E8E1DD] bg-white hover:-translate-y-0.5 hover:border-[#E7B8C5]'}`}>
                          <div className="text-2xl">{m.emoji}</div>
                          <div className="mt-2 text-xs font-medium text-[#5A4E51]">{m.label}</div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }} className="max-w-xl">
                <p className="text-sm font-medium text-[#6E6365] mb-5">In a few words, what happened? <span className="font-normal text-[#8E8583]">(optional)</span></p>
                <div className="relative">
                  <textarea value={form.whatHappened} onChange={(e) => { playTick(); setForm((p) => ({ ...p, whatHappened: e.target.value.slice(0, 160) })) }} maxLength={160} rows={4} placeholder="e.g. I said something careless and hurt you..." className="w-full resize-none rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 pb-10 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white" />
                  <span className="pointer-events-none absolute bottom-3 right-4 text-xs font-medium tabular-nums text-[#8E8583]">{form.whatHappened.length}/160</span>
                </div>
                <p className="mt-5 text-sm text-[#6E6365]">Need a starting point? <span className="font-medium text-[#C81E4C]">Tap to use</span></p>
                <div className="mt-3 flex flex-col gap-3">
                  {WHAT_HAPPENED_SUGGESTIONS.map((text) => (
                    <button key={text.slice(0, 30)} type="button" onClick={() => { playPop(); setForm((p) => ({ ...p, whatHappened: text.slice(0, 160) })) }} className="rounded-xl border border-[#E8DFDC] bg-white px-4 py-3 text-left text-sm leading-relaxed text-[#5A4E51] transition-all hover:-translate-y-0.5 hover:border-[#E7B8C5] hover:bg-[#FFF8FA] hover:text-[#A61731]">
                      {text}
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-sm text-[#8A7A7E]">This shows up as a small note so they know you understand what went wrong. You can skip it if you'd rather just say sorry.</p>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="s3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }} className="max-w-xl">
                <p className="text-sm font-medium text-[#6E6365] mb-5">Write your apology</p>
                <div className="relative">
                  <textarea value={form.apologyLetter} onChange={(e) => { playTick(); setForm((p) => ({ ...p, apologyLetter: e.target.value.slice(0, 2000) })) }} maxLength={2000} rows={10} placeholder={`Dear ${form.recipientName || 'you'},\n\nI'm really sorry...`} className="w-full resize-none rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 pb-10 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white" />
                  <span className="pointer-events-none absolute bottom-3 right-4 text-xs font-medium tabular-nums text-[#8E8583]">{form.apologyLetter.length}/2000</span>
                </div>
                <p className="mt-5 text-sm text-[#6E6365]">Need a starting point? <span className="font-medium text-[#C81E4C]">Tap to use</span></p>
                <div className="mt-3 flex flex-col gap-3">
                  {LETTER_SUGGESTIONS.map((text) => (
                    <button key={text.slice(0, 30)} type="button" onClick={() => { playPop(); setForm((p) => ({ ...p, apologyLetter: text.slice(0, 2000) })) }} className="rounded-xl border border-[#E8DFDC] bg-white px-4 py-3 text-left text-sm leading-relaxed text-[#5A4E51] transition-all hover:-translate-y-0.5 hover:border-[#E7B8C5] hover:bg-[#FFF8FA] hover:text-[#A61731]">
                      {text}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div key="s4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }} className="max-w-xl">
                <p className="text-sm font-medium text-[#6E6365] mb-5">A few promises to make it right</p>
                <div className="flex flex-col gap-3">
                  {form.promises.map((promise, index) => (
                    <div key={index} className="flex items-center gap-2.5 rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-3 py-2.5 transition-colors focus-within:border-[#C81E4C] focus-within:bg-white sm:gap-3 sm:px-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FBE8ED] text-sm text-[#C81E4C]" aria-hidden="true">🤍</span>
                      <input type="text" value={promise} onChange={(e) => handlePromiseChange(index, e.target.value)} maxLength={100} placeholder={`Promise ${index + 1}`} className="min-w-0 flex-1 bg-transparent text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none" aria-label={`Promise ${index + 1}`} />
                      <span className="shrink-0 text-xs font-medium tabular-nums text-[#8E8583]">{promise.length}/100</span>
                      {form.promises.length > 1 && (
                        <button type="button" onClick={() => removePromise(index)} className="shrink-0 rounded-full px-2 py-1 text-xs text-[#A0898D] hover:bg-[#FBE8ED] hover:text-[#A61731]">Remove</button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <button type="button" onClick={addPromise} disabled={form.promises.length >= 5} className="inline-flex items-center gap-2 rounded-full border border-[#E8DFDC] bg-white px-4 py-2 text-sm font-medium text-[#A03A58] transition hover:bg-[#FFF7F9] disabled:cursor-not-allowed disabled:opacity-40"><span aria-hidden="true">+</span> Add a promise</button>
                  <span className="text-xs text-[#9A7E86]">{form.promises.length}/5</span>
                </div>
                <p className="mt-6 text-sm text-[#6E6365]">Need an idea? <span className="font-medium text-[#C81E4C]">Tap to use</span></p>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {PROMISE_SUGGESTIONS.map((text) => (
                    <button key={text} type="button" onClick={() => handlePromiseSuggestion(text)} className="rounded-xl border border-[#E8DFDC] bg-white px-3 py-2.5 text-left text-sm text-[#5A4E51] transition-all hover:-translate-y-0.5 hover:border-[#E7B8C5] hover:bg-[#FFF8FA] hover:text-[#A61731]">{text}</button>
                  ))}
                </div>
                {suggestionNotice && <p className="mt-3 text-sm text-[#C81E4C]" role="status" aria-live="polite">{suggestionNotice}</p>}
              </motion.div>
            )}

            {step === 5 && (
              <motion.div key="s5" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }} className="max-w-xl">
                <p className="text-sm font-medium text-[#6E6365] mb-5">A photo that means something to you both <span className="font-normal text-[#8E8583]">(optional)</span></p>
                <label htmlFor="apology-photos" className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#E0C9CE] bg-[#FBF6F7] px-6 py-10 text-center transition-colors hover:border-[#C81E4C] hover:bg-[#FFF5F7]">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FBE8ED] text-[#C81E4C]">
                    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></svg>
                  </span>
                  <span className="text-sm font-semibold text-[#1E1E1E]">Click to add photos</span>
                  <span className="text-xs text-[#8E8583]">{photos.length}/8 added  PNG or JPG</span>
                  <input id="apology-photos" type="file" accept="image/*" multiple onChange={onPhotos} disabled={photos.length >= 8} className="sr-only" />
                </label>
                {photos.length > 0 && (
                  <div className="mt-5 grid grid-cols-3 gap-3">
                    {photos.map((photo) => (
                      <div key={photo.id} className="group relative aspect-square overflow-hidden rounded-xl border border-[#E8E1DD] bg-[#F5F1EE]">
                        <img src={photo.url} alt={photo.name} className="h-full w-full object-cover" />
                        <button type="button" onClick={() => removePhoto(photo.id)} aria-label={`Remove ${photo.name}`} className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-sm text-white opacity-0 transition-opacity hover:bg-black/80 focus:opacity-100 group-hover:opacity-100">×</button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-8 border-t border-[#EAE2DE] pt-6">
                  <p className="text-sm font-medium text-[#6E6365] mb-3">One last line <span className="font-normal text-[#8E8583]">(optional)</span></p>
                  <input type="text" value={form.closingLine} onChange={(e) => { playTick(); setForm((p) => ({ ...p, closingLine: e.target.value.slice(0, 140) })) }} maxLength={140} placeholder="e.g. I hope we can talk when you're ready." className="w-full rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white" />
                  <div className="mt-2 text-right text-xs font-medium tabular-nums text-[#8E8583]">{form.closingLine.length}/140</div>
                </div>
              </motion.div>
            )}

            {step === 6 && (
              <motion.div key="s6" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }} className="max-w-lg">
                <p className="text-sm font-medium text-[#6E6365] mb-5">Set a secret pass so only they can open it</p>
                <div className="mb-5">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#8E8583]">Pass length</p>
                  <div className="inline-flex rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] p-1">
                    {[4, 6].map((len) => (
                      <button key={len} type="button" onClick={() => handlePinLengthChange(len)} className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${pinLength === len ? 'bg-[#C81E4C] text-white shadow-sm' : 'text-[#6E6365] hover:text-[#A61731]'}`}>{len} digits</button>
                    ))}
                  </div>
                </div>
                <div className="relative pt-5">
                  <FieldLabel htmlFor="pin">Secret pass</FieldLabel>
                  <input id="pin" type="password" inputMode="numeric" autoComplete="new-password" value={pin} onChange={(e) => handlePinChange(e.target.value)} maxLength={pinLength} placeholder={'•'.repeat(pinLength)} className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-center text-lg font-semibold tracking-[0.5em] text-[#1E1E1E] placeholder-[#C9BFBF] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white" />
                </div>
                <p className="mt-2 text-right text-xs font-medium tabular-nums text-[#8E8583]">{pin.length}/{pinLength} digits</p>
                <div className="relative mt-4 pt-5">
                  <FieldLabel htmlFor="pinHint">Hint <span className="font-normal text-[#8E8583]">(optional)</span></FieldLabel>
                  <input id="pinHint" type="text" value={pinHint} onChange={(e) => { playTick(); setPinHint(e.target.value.slice(0, 60)) }} placeholder="e.g. The day we met" className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white" />
                </div>
                <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#E7D8DA] bg-[#FBF6F7] px-4 py-3 text-sm text-[#6E6365]">
                  <span className="mt-0.5 shrink-0 text-[#C81E4C]" aria-hidden="true"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10" width="14" height="10" rx="2.2" /><path d="M8 10V7a4 4 0 1 1 8 0v3" /><circle cx="12" cy="15" r="1" fill="currentColor" stroke="none" /></svg></span>
                  <p>Your apology will be locked. Only someone who enters this pass can open it.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="sticky bottom-0 z-20 -mx-8 mt-8 flex items-center justify-between gap-4 border-t border-[#EAE2DE] bg-[#FAF7F5]/95 px-8 py-4 backdrop-blur-md sm:-mx-16 sm:px-16 lg:static lg:mx-0 lg:max-w-2xl lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-6 lg:backdrop-blur-none">
          <button type="button" onClick={back} disabled={step === 1 || isSaving} className="inline-flex items-center gap-2 rounded-xl border border-[#E8DFDC] bg-white/70 px-4 py-3 text-sm font-medium text-[#6E6365] transition-all hover:border-[#E7B8C5] hover:text-[#A61731] disabled:cursor-not-allowed disabled:opacity-40 lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0 lg:py-0">← Back</button>
          <div className="flex flex-col items-end gap-2">
            {saveError && <p className="text-sm font-medium text-[#C81E4C]" role="alert">{saveError}</p>}
            <button type="button" onClick={next} disabled={!canContinue || isSaving} className={`inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold shadow-sm transition-all active:scale-95 ${canContinue && !isSaving ? 'bg-[#C81E4C] text-white hover:bg-[#B01840]' : 'bg-[#E5E0DD] text-[#9E9795] cursor-not-allowed'}`}>
              <span>{isSaving ? 'Locking...' : step === 6 ? 'Lock the gift' : 'Next'}</span>
              {!isSaving && <span aria-hidden="true">{step === 6 ? '🔒' : '→'}</span>}
            </button>
          </div>
        </div>
      </main>
      <SealLoader isOpen={sealOpen} progress={sealProgress} isDone={sealDone} />
    </div>
  )
}

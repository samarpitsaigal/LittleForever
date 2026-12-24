import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { createAnniversaryGift, uploadAnniversaryPhotos, uploadAnniversaryVoice } from '../api/anniversary'
import { playChime, playClick, playPop, playTick } from '../utils/sfx'
import { useNavigationGuard } from '../components/navigationGuardContext'
import SealLoader from '../components/SealLoader'
import { warmBackend } from '../utils/apiWarmup'

const SPARKS = Array.from({ length: 14 }).map((_, i) => ({
  id: i,
  left: 4 + ((i * 17) % 92),
  top: 6 + ((i * 29) % 84),
  size: 10 + ((i * 7) % 14),
  delay: (i % 6) * 0.35,
  dur: 2.4 + ((i % 5) * 0.35),
  icon: ['✦', '❤', '❀', '♥'][i % 4],
}))

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Could not read image'))
    reader.readAsDataURL(file)
  })
}

function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
}

const emptyMilestone = () => ({ date: '', title: '', note: '' })

function normalizeMilestoneDraft(list) {
  const arr = Array.isArray(list)
    ? list.slice(0, 6).map((m) => ({
        date: String(m?.date ?? '').slice(0, 40),
        title: String(m?.title ?? '').slice(0, 80),
        note: String(m?.note ?? '').slice(0, 160),
      }))
    : []
  return arr.length ? arr : [emptyMilestone(), emptyMilestone(), emptyMilestone()]
}

function normalizePromiseDraft(list) {
  const arr = Array.isArray(list) ? list.slice(0, 5).map((p) => String(p ?? '').slice(0, 80)) : []
  return Array.from({ length: 5 }, (_, i) => arr[i] ?? '')
}

function pickAudioMime() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return ''
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ]
  return candidates.find((t) => MediaRecorder.isTypeSupported(t)) || ''
}

function FloatingLove() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {SPARKS.map((s) => (
        <motion.span
          key={s.id}
          className="absolute select-none text-[#E7A9BA]"
          style={{ left: `${s.left}%`, top: `${s.top}%`, fontSize: s.size }}
          animate={{ y: [0, -18, 0], opacity: [0.2, 0.75, 0.2], rotate: [0, 18, -10, 0], scale: [0.9, 1.15, 0.9] }}
          transition={{ duration: s.dur, delay: s.delay, repeat: Infinity, ease: 'easeInOut' }}
        >
          {s.icon}
        </motion.span>
      ))}
    </div>
  )
}

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <div className="mb-2 flex items-end justify-between gap-3">
        <span className="text-sm font-semibold text-[#5A2D3A]">{label}</span>
        {hint ? <span className="text-xs text-[#9A7E86]">{hint}</span> : null}
      </div>
      {children}
    </label>
  )
}

const inputCls =
  'w-full rounded-2xl border border-[#EBCFD7] bg-white/90 px-3 py-2.5 text-sm text-[#2B1D21] outline-none transition placeholder:text-[#B7A7AB] focus:border-[#D46A86] focus:ring-4 focus:ring-[#F7DFE6] sm:px-4 sm:py-3'

const STEPS = [
  { num: '01', label: 'Anniversary details' },
  { num: '02', label: 'Memories & before/after' },
  { num: '03', label: 'Our journey' },
  { num: '04', label: 'From your heart' },
  { num: '05', label: 'Forever promises' },
  { num: '06', label: 'Voice note' },
  { num: '07', label: 'Lock it' },
]

const STEP_META = {
  1: { heading: 'Make it personal', sub: 'Fill in the details you want to remember forever.' },
  2: { heading: 'Save your favorite moments', sub: 'Add memory photos and a before & after comparison.' },
  3: { heading: 'Walk down memory lane', sub: 'Collect the milestones that made you both who you are today.' },
  4: { heading: 'Words straight from your heart', sub: 'Share 5 reasons and a little note from the heart.' },
  5: { heading: 'Promise them forever', sub: 'Write the little promises and the name only you call them.' },
  6: { heading: 'Leave a voice note', sub: 'Record a little message in your own voice — something they can replay forever.' },
  7: { heading: 'Lock the gift', sub: 'Set a secret pass so only they can open it.' },
}

const REASON_SUGGESTIONS = [
  'You make ordinary days feel special',
  'You understand me like no one else',
  'Your smile still melts my heart',
  'You support my dreams always',
  'Life is better with you by my side',
  'You make me laugh when I need it most',
  'You love me at my worst and best',
  'Home feels like wherever you are',
]

const LETTER_SUGGESTIONS = [
  'Every day with you feels like my favorite love story.',
  'I still get butterflies when I think about us.',
  'Thank you for choosing me, again and again.',
  'You are my today and all of my tomorrows.',
]

const MILESTONE_SUGGESTIONS = [
  'Our first date',
  'The day we said “I do”',
  'Our first trip together',
  'Moving in together',
]

const PROMISE_SUGGESTIONS = [
  'Always be your safe place',
  'Keep choosing you, every single day',
  'Make a thousand more memories with you',
  'Cheer you on in everything you do',
  'Never stop saying “I love you”',
]

function BeforeAfter({ beforeSrc, afterSrc }) {
  const wrapRef = useRef(null)
  const [pos, setPos] = useState(56)
  const [dragging, setDragging] = useState(false)
  const [wrapW, setWrapW] = useState(0)

  const measure = () => {
    const w = wrapRef.current?.offsetWidth || 0
    if (w) setWrapW(w)
  }

  const setFromClientX = (clientX) => {
    const rect = wrapRef.current?.getBoundingClientRect()
    if (!rect) return
    const next = ((clientX - rect.left) / rect.width) * 100
    setPos(Math.max(0, Math.min(100, next)))
  }

  const onPointerDown = (e) => {
    if (!beforeSrc || !afterSrc) return
    e.preventDefault()
    measure()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDragging(true)
    setFromClientX(e.clientX)
  }
  const onPointerMove = (e) => {
    if (!dragging) return
    setFromClientX(e.clientX)
  }
  const onPointerUp = () => setDragging(false)

  const hasBoth = Boolean(beforeSrc && afterSrc)

  return (
    <div className="relative">
      <div
        ref={wrapRef}
        className={`relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-[2rem] border border-white/80 bg-[#F8F1F3] shadow-[0_24px_60px_-24px_rgba(120,50,70,0.45)] ${hasBoth ? 'cursor-ew-resize touch-none select-none' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        style={{ touchAction: hasBoth ? 'none' : 'auto' }}
      >
        {afterSrc ? (
          <img src={afterSrc} alt="After" className="absolute inset-0 h-full w-full object-cover" draggable={false} onLoad={measure} />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#FBECEF] to-[#F6E2D8] px-8 text-center">
            <div>
              <p className="text-3xl">🕰️</p>
              <p className="mt-3 font-serif text-xl font-semibold text-[#7A3E52]">After photo</p>
              <p className="mt-1 text-sm text-[#8E6E78]">Upload the &quot;now&quot; photo to complete the comparison.</p>
            </div>
          </div>
        )}

        {beforeSrc ? (
          <div className="absolute inset-0 overflow-hidden" style={{ width: `${pos}%` }}>
            <img
              src={beforeSrc}
              alt="Before"
              className="absolute inset-0 h-full max-w-none object-cover"
              style={{ width: wrapW ? `${wrapW}px` : '100%' }}
              draggable={false}
              onLoad={measure}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/5 to-transparent" />
          </div>
        ) : (
          <div className="absolute inset-y-0 left-0 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#F3E6EA] to-[#EEDDD2] px-6 text-center" style={{ width: `${pos}%` }}>
            <div className="max-w-[180px]">
              <p className="text-3xl">📷</p>
              <p className="mt-2 font-serif text-lg font-semibold text-[#7A3E52]">Before photo</p>
              <p className="mt-1 text-xs text-[#8E6E78]">Upload the &quot;then&quot; photo.</p>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute inset-y-0 z-10" style={{ left: `${pos}%` }}>
          <div className="absolute inset-y-0 -translate-x-1/2 w-[3px] bg-white shadow-[0_0_0_1px_rgba(200,30,76,0.15)]" />
        </div>

        <div
          className={`absolute top-1/2 z-20 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-[#C81E4C] text-white shadow-[0_10px_24px_rgba(200,30,76,0.35)] transition ${hasBoth ? 'scale-100' : 'opacity-60'} ${dragging ? 'scale-95' : ''}`}
          style={{ left: `${pos}%` }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 7 4 12l4 5" />
            <path d="M16 7l4 5-4 5" />
            <path d="M12 6v12" />
          </svg>
        </div>

        <div className="pointer-events-none absolute left-4 top-4 z-10 rounded-full bg-black/35 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-sm">Before</div>
        <div className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-[#C81E4C]/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-sm">After</div>

        {hasBoth && (
          <motion.div
            className="pointer-events-none absolute bottom-4 left-1/2 z-10 -translate-x-1/2 rounded-full bg-white/90 px-4 py-2 text-xs font-medium text-[#7A3E52] shadow"
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            Drag to see the glow-up
          </motion.div>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-[#8E737B]">
        {hasBoth ? 'Drag left or right to compare' : 'Upload both photos to start comparing'}
      </p>
    </div>
  )
}

// Draft is scoped to the current history entry (location.key is preserved on reload,
// but a fresh visit from Home gets a new key -> empty form).
const getDraftKey = (locationKey) => `anniversary_draft_v2_${locationKey || 'default'}`
const loadDraft = (draftKey) => {
  if (typeof window === 'undefined') return null
  try {
    // Drop drafts saved before the journey/promises steps were added.
    Object.keys(localStorage)
      .filter((key) => key.startsWith('anniversary_draft_') && key !== draftKey)
      .forEach((key) => localStorage.removeItem(key))
    return JSON.parse(localStorage.getItem(draftKey) || 'null')
  } catch { return null }
}

export default function Anniversary() {
  const navigate = useNavigate()
  const location = useLocation()
  const draftKey = getDraftKey(location.key)
  const [initialDraft] = useState(() => loadDraft(draftKey))
  const [step, setStep] = useState(() => {
    const n = Number(initialDraft?.step)
    return n >= 1 && n <= 7 ? n : 1
  })
  const [form, setForm] = useState(() => {
    const f = initialDraft?.form || {}
    const reasons = Array.isArray(f.reasons) && f.reasons.length === 5
      ? f.reasons.map((r) => String(r ?? '').slice(0, 70))
      : ['', '', '', '', '']
    return {
      couple: String(f.couple ?? ''),
      partner: String(f.partner ?? ''),
      date: String(f.date ?? ''),
      years: String(f.years ?? ''),
      title: String(f.title ?? ''),
      nickname: String(f.nickname ?? '').slice(0, 30),
      milestones: normalizeMilestoneDraft(f.milestones),
      promises: normalizePromiseDraft(f.promises),
      note: String(f.note ?? '').slice(0, 600),
      reasons,
    }
  })
  const [reasonWarning, setReasonWarning] = useState('')
  const [suggestionNotice, setSuggestionNotice] = useState('')
  const [memories, setMemories] = useState([])
  const [beforeFile, setBeforeFile] = useState(null)
  const [afterFile, setAfterFile] = useState(null)
  const [beforeSrc, setBeforeSrc] = useState('')
  const [afterSrc, setAfterSrc] = useState('')

  // Lock / save
  const [pin, setPin] = useState('')
  const [pinLength, setPinLength] = useState(() => {
    const len = Number(initialDraft?.pinLength)
    return len === 4 || len === 6 ? len : 4
  })
  const [pinHint, setPinHint] = useState(() =>
    typeof initialDraft?.pinHint === 'string' ? initialDraft.pinHint.slice(0, 60) : ''
  )
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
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

  // Wake a sleeping API while the visitor fills in the gift, so locking is instant.
  useEffect(() => { warmBackend() }, [])

  // Persist draft (step + form + hint/pinLength) so reload keeps the same step
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const draft = { step, form, pinLength, pinHint }
      localStorage.setItem(draftKey, JSON.stringify(draft))
    } catch { /* ignore storage errors */ }
  }, [step, form, pinLength, pinHint, draftKey])

  // Bring the new step's fields back into view whenever the step changes (all screen sizes).
  const formTopRef = useRef(null)
  const previousStepRef = useRef(step)
  useEffect(() => {
    if (previousStepRef.current === step) return
    previousStepRef.current = step
    formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [step])

  // Voice note state
  const [voiceUrl, setVoiceUrl] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(0)
  const [recordError, setRecordError] = useState('')
  const [isPlayingVoice, setIsPlayingVoice] = useState(false)
  const mediaRecorderRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const streamRef = useRef(null)
  const audioRef = useRef(null)
  const voiceBlobRef = useRef(null)
  const voiceMimeRef = useRef('')

  // Warn before leaving while the visitor is still filling in a gift.
  const navigationGuard = useNavigationGuard()
  const hasUnsavedChanges = useMemo(() => {
    return Boolean(
      form.couple.trim() ||
        form.partner.trim() ||
        form.date ||
        form.years ||
        form.title ||
        form.nickname ||
        form.milestones.some((m) => m.date || m.title || m.note) ||
        form.promises.some((p) => p.trim()) ||
        form.note ||
        form.reasons.some((r) => r.trim()) ||
        memories.length ||
        beforeSrc ||
        afterSrc ||
        voiceUrl ||
        pin ||
        pinHint
    )
  }, [form, memories.length, beforeSrc, afterSrc, voiceUrl, pin, pinHint])

  useEffect(() => {
    if (!navigationGuard) return undefined
    navigationGuard.register(
      hasUnsavedChanges,
      'You have started filling in an anniversary gift. Leaving now will take you to another page.'
    )
    return () => navigationGuard.register(false, '')
  }, [navigationGuard, hasUnsavedChanges])

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  useEffect(() => {
    return () => {
      clearTimer()
      stopStream()
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try { mediaRecorderRef.current.stop() } catch { /* ignore */ }
      }
      if (voiceUrl) URL.revokeObjectURL(voiceUrl)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const startRecording = async () => {
    playClick()
    setRecordError('')
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0 }
    setIsPlayingVoice(false)
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setRecordError('Voice recording is not supported in this browser.')
      return
    }
    if (typeof MediaRecorder === 'undefined') {
      setRecordError('Voice recording is not supported in this browser.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const mime = pickAudioMime()
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream)
      chunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: mime })
        voiceBlobRef.current = blob
        voiceMimeRef.current = mime
        const url = URL.createObjectURL(blob)
        setVoiceUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev)
          return url
        })
        chunksRef.current = []
        stopStream()
        clearTimer()
        setIsRecording(false)
      }
      recorder.onerror = () => {
        setRecordError('Something went wrong while recording. Please try again.')
        setIsRecording(false)
        clearTimer()
        stopStream()
      }
      mediaRecorderRef.current = recorder
      setRecordSeconds(0)
      recorder.start(250)
      setIsRecording(true)
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1)
      }, 1000)
    } catch (err) {
      stopStream()
      const name = err?.name || ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setRecordError('Microphone permission was denied. Please allow mic access and try again.')
      } else if (name === 'NotFoundError') {
        setRecordError('No microphone found. Please connect a mic and try again.')
      } else {
        setRecordError('Could not start recording. Please try again.')
      }
    }
  }

  const stopRecording = () => {
    playClick()
    const rec = mediaRecorderRef.current
    if (rec && rec.state !== 'inactive') {
      try { rec.stop() } catch { /* ignore */ }
    } else {
      setIsRecording(false)
      clearTimer()
      stopStream()
    }
  }

  const resetVoice = () => {
    playClick()
    if (isRecording) {
      const rec = mediaRecorderRef.current
      if (rec) rec.onstop = null
      if (rec && rec.state !== 'inactive') { try { rec.stop() } catch { /* ignore */ } }
      clearTimer()
      stopStream()
      setIsRecording(false)
    }
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    setIsPlayingVoice(false)
    setVoiceUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return ''
    })
    voiceBlobRef.current = null
    voiceMimeRef.current = ''
    setRecordSeconds(0)
    setRecordError('')
  }

  const togglePlayVoice = () => {
    playClick()
    const el = audioRef.current
    if (!el) return
    if (el.paused) {
      el.play().then(() => setIsPlayingVoice(true)).catch(() => setIsPlayingVoice(false))
    } else {
      el.pause()
      setIsPlayingVoice(false)
    }
  }

  const heading = useMemo(() => {
    const a = form.couple.trim()
    const b = form.partner.trim()
    if (a && b) return `${a} & ${b}`
    if (a || b) return a || b
    return 'Your love story'
  }, [form.couple, form.partner])

  const meta = STEP_META[step] || STEP_META[1]
  const onChange = (key) => (e) => {
    playTick()
    setForm((p) => ({ ...p, [key]: e.target.value }))
  }

  const handleReasonChange = (index, value) => {
    playTick()
    setReasonWarning('')
    setForm((p) => {
      const reasons = [...p.reasons]
      reasons[index] = value.slice(0, 70)
      return { ...p, reasons }
    })
  }

  const handleReasonSuggestion = (text) => {
    const emptyIndex = form.reasons.findIndex((r) => !r.trim())
    if (emptyIndex === -1) {
      setReasonWarning('All 5 reason boxes are filled. Clear one to add a suggestion.')
      return
    }
    playPop()
    setReasonWarning('')
    setForm((p) => {
      const reasons = [...p.reasons]
      reasons[emptyIndex] = text
      return { ...p, reasons }
    })
  }

  const handleNoteSuggestion = (text) => {
    playPop()
    setForm((p) => ({ ...p, note: text.slice(0, 600) }))
  }

  const updateMilestone = (index, key, value) => {
    playTick()
    setSuggestionNotice('')
    setForm((p) => ({
      ...p,
      milestones: p.milestones.map((m, i) => (i === index ? { ...m, [key]: value } : m)),
    }))
  }

  const addMilestone = () => {
    if (form.milestones.length >= 6) return
    playPop()
    setSuggestionNotice('')
    setForm((p) => ({ ...p, milestones: [...p.milestones, emptyMilestone()] }))
  }

  const removeMilestone = (index) => {
    playClick()
    setSuggestionNotice('')
    setForm((p) => ({
      ...p,
      milestones: p.milestones.filter((_, i) => i !== index),
    }))
  }

  const handleMilestoneSuggestion = (title) => {
    const emptyIndex = form.milestones.findIndex((m) => !m.title.trim())
    if (emptyIndex === -1) {
      setSuggestionNotice('All milestone boxes are filled. Clear one to add a suggestion.')
      return
    }
    playPop()
    setSuggestionNotice('')
    setForm((p) => ({
      ...p,
      milestones: p.milestones.map((m, i) => (i === emptyIndex ? { ...m, title } : m)),
    }))
  }

  const handlePromiseChange = (index, value) => {
    playTick()
    setSuggestionNotice('')
    setForm((p) => ({
      ...p,
      promises: p.promises.map((text, i) => (i === index ? value.slice(0, 80) : text)),
    }))
  }

  const handlePromiseSuggestion = (text) => {
    const emptyIndex = form.promises.findIndex((p) => !p.trim())
    if (emptyIndex === -1) {
      setSuggestionNotice('All 5 promise boxes are filled. Clear one to add a suggestion.')
      return
    }
    playPop()
    setSuggestionNotice('')
    setForm((p) => ({
      ...p,
      promises: p.promises.map((value, i) => (i === emptyIndex ? text.slice(0, 80) : value)),
    }))
  }

  const onMemories = async (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    const next = []
    for (const file of files.slice(0, 12 - memories.length)) {
      const src = await fileToDataUrl(file)
      next.push({ id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`, src, name: file.name, file })
    }
    setMemories((prev) => [...prev, ...next].slice(0, 12))
    if (next.length) playPop()
    e.target.value = ''
  }

  const removeMemory = (id) => {
    playClick()
    setMemories((prev) => prev.filter((m) => m.id !== id))
  }
  const onBefore = async (e) => { const f = e.target.files?.[0]; if (f) { playPop(); setBeforeFile(f); setBeforeSrc(await fileToDataUrl(f)) } }
  const onAfter = async (e) => { const f = e.target.files?.[0]; if (f) { playPop(); setAfterFile(f); setAfterSrc(await fileToDataUrl(f)) } }

  const handlePinChange = (value) => {
    playTick()
    setPin(value.replace(/\D/g, '').slice(0, pinLength))
  }
  const handlePinLengthChange = (len) => {
    playClick()
    setPinLength(len)
    setPin((prev) => prev.slice(0, len))
  }

  const isStep1Valid = form.couple.trim().length > 0 && form.partner.trim().length > 0
  const isStep3Valid = form.milestones.some((m) => m.title.trim().length > 0)
  const isStep4Valid = form.reasons.every((r) => r.trim().length > 0)
  const isStep5Valid = form.promises.some((p) => p.trim().length > 0)
  const isStep7Valid = pin.length === pinLength

  const canContinue =
    (step === 1 && isStep1Valid) ||
    step === 2 ||
    (step === 3 && isStep3Valid) ||
    (step === 4 && isStep4Valid) ||
    (step === 5 && isStep5Valid) ||
    step === 6 ||
    (step === 7 && isStep7Valid)

  const lockGift = async () => {
    setIsSaving(true)
    setSaveError('')
    setSealDone(false)
    setSealProgress(4)
    setSealOpen(true)
    const progressTimer = window.setInterval(() => {
      setSealProgress((prev) => (prev < 88 ? Math.min(88, prev + 3) : prev))
    }, 140)
    sealTimersRef.current.push(progressTimer)

    try {
      let voiceFile = null
      let voiceMime = ''
      if (voiceBlobRef.current) {
        voiceMime = voiceMimeRef.current || voiceBlobRef.current.type || 'audio/webm'
        const ext = voiceMime.includes('mp4') || voiceMime.includes('m4a') ? 'm4a' : voiceMime.includes('ogg') ? 'ogg' : voiceMime.includes('wav') ? 'wav' : 'webm'
        voiceFile = new File([voiceBlobRef.current], `voice-note.${ext}`, { type: voiceMime })
      }

      // Fire all uploads in parallel so locking doesn't wait for each round-trip.
      const [memoriesResult, beforeResult, afterResult, voiceResult] = await Promise.all([
        memories.length ? uploadAnniversaryPhotos(memories.map((m) => m.file)) : Promise.resolve([]),
        beforeFile ? uploadAnniversaryPhotos([beforeFile]) : Promise.resolve(null),
        afterFile ? uploadAnniversaryPhotos([afterFile]) : Promise.resolve(null),
        voiceFile ? uploadAnniversaryVoice(voiceFile, recordSeconds) : Promise.resolve(null),
      ])

      const uploadedMemories = memoriesResult.map((p) => ({ url: p.url, filename: p.filename }))
      const beforePhoto = beforeResult?.[0]
        ? { url: beforeResult[0].url, filename: beforeResult[0].filename }
        : null
      const afterPhoto = afterResult?.[0]
        ? { url: afterResult[0].url, filename: afterResult[0].filename }
        : null
      const voiceNote = voiceResult
        ? {
            url: voiceResult.url,
            filename: voiceResult.filename,
            mimeType: voiceResult.mimeType || voiceMime,
            durationSeconds: recordSeconds,
          }
        : { url: '', filename: '', mimeType: '', durationSeconds: 0 }

      const gift = await createAnniversaryGift({
        coupleName: form.couple,
        partnerName: form.partner,
        anniversaryDate: form.date,
        yearsTogether: form.years,
        title: form.title,
        nickname: form.nickname,
        milestones: form.milestones.filter((m) => m.title.trim()),
        promises: form.promises.filter((p) => p.trim()),
        memories: uploadedMemories,
        beforePhoto,
        afterPhoto,
        reasons: form.reasons,
        loveNote: form.note,
        voiceNote,
        pin,
        pinLength,
        pinHint,
      })

      window.clearInterval(progressTimer)
      setSealProgress(100)
      setSealDone(true)
      try { localStorage.removeItem(draftKey) } catch { /* ignore */ }
      playChime()
      const navTimer = window.setTimeout(() => {
        navigate(`/anniversary/gift/${gift.slug}`, { state: { owner: true } })
      }, 1100)
      sealTimersRef.current.push(navTimer)
    } catch (err) {
      window.clearInterval(progressTimer)
      setSealOpen(false)
      setSealDone(false)
      setSealProgress(0)
      setIsSaving(false)
      setSaveError(err.message || 'Could not lock the gift. Please try again.')
    }
  }

  const handleNext = async () => {
    if (!canContinue || isSaving) return
    playChime()
    if (step === 7) {
      await lockGift()
      return
    }
    setStep((p) => Math.min(7, p + 1))
  }

  const next = handleNext
  const back = () => { playClick(); setStep((p) => Math.max(1, p - 1)) }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FAF7F5] text-[#1E1E1E]">
      <aside className="relative lg:col-span-5 bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#F9F3F2] px-8 py-6 sm:px-12 sm:py-8 flex flex-col justify-between overflow-hidden border-b lg:border-b-0 lg:border-r border-[#EDE3E4]">
        <div className="pointer-events-none absolute -left-10 top-24 h-40 w-40 rounded-full bg-white/30 blur-2xl" />
        <div className="pointer-events-none absolute right-6 bottom-24 h-32 w-32 rounded-full bg-[#F3C9D4]/40 blur-2xl" />
        <FloatingLove />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/75 backdrop-blur-xs px-3.5 py-1.5 text-xs font-medium text-[#5A4E51] shadow-2xs">
            <span className="text-[#A81C34]" aria-hidden="true">❤</span>
            <span>Anniversary</span>
          </div>

          <div className="mt-4 flex items-baseline gap-1.5">
            <span className="font-serif text-7xl sm:text-8xl font-bold tracking-tight text-[#A61731] leading-none">
              {String(step).padStart(2, '0')}
            </span>
            <span className="text-sm font-medium text-[#8C7B7E]">/ 07</span>
          </div>

          <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-bold text-[#1E1E1E] tracking-tight">
            {meta.heading}
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#6E6365]">{meta.sub}</p>

          <div className="mt-4 rounded-2xl border border-white/70 bg-white/60 p-3 backdrop-blur-sm">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B35A72]">Preview</p>
            <p className="mt-1.5 font-serif text-2xl font-bold text-[#2B1D21]">{heading}</p>
            <p className="mt-1 text-sm text-[#7A666B]">
              {form.years ? `${form.years} beautiful years together` : 'A milestone worth celebrating'}
              {form.date ? ` • ${form.date}` : ''}
            </p>
          </div>
        </div>

        <nav aria-label="Progress" className="relative z-10 mt-6 pt-2">
          <ul className="divide-y divide-[#E7D8DA]">
            {STEPS.map((s, idx) => {
              const n = idx + 1
              const active = n === step
              return (
                <li key={s.num} className="py-2 flex items-center gap-4 text-xs sm:text-sm">
                  <span className={`font-semibold tracking-wider ${active ? 'text-[#A61731]' : 'text-[#B5A9AB]'}`}>{s.num}</span>
                  <span className={active ? 'font-semibold text-[#1E1E1E]' : 'font-normal text-[#A89D9F]'}>{s.label}</span>
                </li>
              )
            })}
          </ul>
        </nav>
      </aside>

      <main className="lg:col-span-7 flex flex-col justify-between px-8 pb-6 pt-6 sm:px-16 sm:pt-8 lg:pb-8">
        <div ref={formTopRef} className="max-w-2xl w-full scroll-mt-20 pt-2 lg:scroll-mt-24">
          {step > 1 && (
            <button
              type="button"
              onClick={back}
              disabled={isSaving}
              className="mb-3 hidden items-center gap-2 rounded-full border border-[#EBCFD7] bg-white px-4 py-2 text-sm font-medium text-[#7A4355] transition hover:bg-[#FFF7F9] disabled:cursor-not-allowed disabled:opacity-40 lg:inline-flex"
            >
              <span aria-hidden="true">←</span> Back
            </button>
          )}
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="step-1" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }}>
                <p className="text-sm font-medium text-[#6E6365] mb-3">Tell us about your anniversary</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Your name"><input className={inputCls} value={form.couple} onChange={onChange('couple')} placeholder="e.g. Samarpit" /></Field>
                  <Field label="Partner's name"><input className={inputCls} value={form.partner} onChange={onChange('partner')} placeholder="e.g. Ishita" /></Field>
                  <Field label="Anniversary date"><input type="date" className={inputCls} value={form.date} onChange={onChange('date')} /></Field>
                  <Field label="Years together" hint="optional"><input className={inputCls} value={form.years} onChange={onChange('years')} placeholder="e.g. 3" inputMode="numeric" /></Field>
                  <div className="sm:col-span-2"><Field label="Title / headline" hint="optional"><input className={inputCls} value={form.title} onChange={onChange('title')} placeholder="e.g. Three years of us" /></Field></div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="step-2" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }} className="space-y-8">
                <div>
                  <p className="text-sm font-medium text-[#6E6365] mb-5">Add your favorite memories</p>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#EBCFD7] bg-[#FFF7F9] px-5 py-3 text-sm font-semibold text-[#A03A58] transition hover:bg-[#FCEEF2]">
                    <input type="file" accept="image/*" multiple className="hidden" onChange={onMemories} />
                    <span aria-hidden="true">＋</span> Add photos
                  </label>
                  <span className="ml-3 text-xs text-[#9A7E86]">{memories.length}/12 photos</span>

                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <AnimatePresence initial={false}>
                      {memories.map((m, i) => (
                        <motion.div key={m.id} layout initial={{ opacity: 0, scale: 0.9, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.3 }} className="group relative aspect-square overflow-hidden rounded-2xl border border-white bg-[#F8F1F3] shadow-sm">
                          <img src={m.src} alt={m.name || `Memory ${i + 1}`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                          <button type="button" onClick={() => removeMemory(m.id)} className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-sm text-[#7A3E52] shadow opacity-0 transition group-hover:opacity-100" aria-label="Remove photo">×</button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    {!memories.length && (
                      <div className="col-span-2 rounded-2xl border border-dashed border-[#EBCFD7] bg-[#FFF9FA] p-6 text-center sm:col-span-3">
                        <p className="text-2xl" aria-hidden="true">📸</p>
                        <p className="mt-2 text-sm font-medium text-[#7A4355]">No photos yet</p>
                        <p className="mt-1 text-xs text-[#9A7E86]">Add a few memories to bring this page to life.</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t border-[#EFE3E5] pt-7">
                  <p className="text-sm font-medium text-[#6E6365] mb-1">Before & after</p>
                  <p className="text-sm text-[#8A7A7E] mb-5">Pick a “before” and “after” photo, then drag to compare.</p>
                  <div className="grid gap-4 sm:grid-cols-2 max-w-xl">
                    <label className="block">
                      <span className="mb-2 block text-sm font-semibold text-[#5A2D3A]">Before photo</span>
                      <input type="file" accept="image/*" onChange={onBefore} className="block w-full text-sm text-[#6F5C61] file:mr-3 file:rounded-full file:border-0 file:bg-[#FBE8ED] file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-[#A03A58] hover:file:bg-[#F7DCE5]" />
                    </label>
                    <label className="block">
                      <span className="mb-2 block text-sm font-semibold text-[#5A2D3A]">After photo</span>
                      <input type="file" accept="image/*" onChange={onAfter} className="block w-full text-sm text-[#6F5C61] file:mr-3 file:rounded-full file:border-0 file:bg-[#FBE8ED] file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-[#A03A58] hover:file:bg-[#F7DCE5]" />
                    </label>
                  </div>
                  <div className="mt-6"><BeforeAfter beforeSrc={beforeSrc} afterSrc={afterSrc} /></div>
                  <div className="mt-4">
                    <button type="button" onClick={() => { playClick(); setBeforeSrc(''); setAfterSrc(''); setBeforeFile(null); setAfterFile(null); }} className="rounded-full border border-[#EBCFD7] bg-white px-5 py-2.5 text-sm font-semibold text-[#7A4355] transition hover:bg-[#FFF7F9]">Clear comparison</button>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }} className="space-y-6">
                <div>
                  <p className="text-sm font-medium text-[#6E6365]">The moments that brought you here</p>
                  <p className="mt-1 text-sm text-[#8A7A7E]">Add up to 6 milestones — we&apos;ll turn them into a timeline on the gift.</p>
                </div>

                <div className="flex max-w-xl flex-col gap-4">
                  <AnimatePresence initial={false}>
                    {form.milestones.map((milestone, index) => (
                      <motion.div
                        key={index}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.28 }}
                        className="rounded-2xl border border-[#EBCFD7] bg-[#FFF8FA] p-4 sm:p-5"
                      >
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#B35A72]">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FBE8ED] text-sm font-bold text-[#C81E4C]">{index + 1}</span>
                            Milestone
                          </span>
                          <button
                            type="button"
                            onClick={() => removeMilestone(index)}
                            disabled={form.milestones.length === 1}
                            className="rounded-full px-3 py-1.5 text-xs font-medium text-[#A03A58] transition hover:bg-[#FBE8ED] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Remove
                          </button>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Field label="When" hint="optional">
                            <input className={inputCls} value={milestone.date} onChange={(e) => updateMilestone(index, 'date', e.target.value.slice(0, 40))} placeholder="e.g. 14 Feb 2021" maxLength={40} />
                          </Field>
                          <Field label="The moment">
                            <input className={inputCls} value={milestone.title} onChange={(e) => updateMilestone(index, 'title', e.target.value.slice(0, 80))} placeholder="e.g. Our first date" maxLength={80} />
                          </Field>
                        </div>
                        <div className="mt-3">
                          <Field label="A little memory" hint="optional">
                            <input className={inputCls} value={milestone.note} onChange={(e) => updateMilestone(index, 'note', e.target.value.slice(0, 160))} placeholder="What made this day special?" maxLength={160} />
                          </Field>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={addMilestone}
                    disabled={form.milestones.length >= 6}
                    className="inline-flex items-center gap-2 rounded-full border border-[#EBCFD7] bg-white px-5 py-2.5 text-sm font-semibold text-[#A03A58] transition hover:bg-[#FFF7F9] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span aria-hidden="true">＋</span> Add a milestone
                  </button>
                  <span className="text-xs text-[#9A7E86]">{form.milestones.length}/6 milestones</span>
                </div>

                <div className="max-w-xl border-t border-[#F0E2E6] pt-6">
                  <p className="text-sm text-[#6E6365]">Need a spark? <span className="font-medium text-[#C81E4C]">Tap to use</span></p>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {MILESTONE_SUGGESTIONS.map((text) => (
                      <button key={text} type="button" onClick={() => handleMilestoneSuggestion(text)} className="rounded-xl border border-[#ECDADD] bg-white px-3 py-2.5 text-left text-sm text-[#5A4E51] transition-all hover:-translate-y-0.5 hover:border-[#E7B8C5] hover:bg-[#FFF8FA] hover:text-[#A61731]">{text}</button>
                    ))}
                  </div>
                  {suggestionNotice && <p className="mt-3 text-sm text-[#C81E4C]" role="status" aria-live="polite">{suggestionNotice}</p>}
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div key="step-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }}>
                <p className="text-sm font-medium text-[#6E6365] mb-5">Write 5 reasons you still choose them</p>
                <div className="flex flex-col gap-4 max-w-xl">
                  {form.reasons.map((reason, index) => (
                    <div key={index} className="flex items-center gap-2.5 rounded-xl border border-[#EBCFD7] bg-[#FFF8FA] px-3 py-2.5 transition-colors focus-within:border-[#D46A86] focus-within:bg-white sm:gap-3 sm:px-4 sm:py-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FBE8ED] text-sm font-semibold text-[#C81E4C]">{index + 1}</div>
                      <input type="text" value={reason} onChange={(e) => handleReasonChange(index, e.target.value)} maxLength={70} placeholder={`Reason ${index + 1}`} className="min-w-0 flex-1 bg-transparent font-serif text-base italic tracking-wide text-[#4A2F38] placeholder:font-sans placeholder:not-italic placeholder:tracking-normal placeholder:text-[#B7A7AB] outline-none sm:text-lg" aria-label={`Reason ${index + 1}`} />
                      <span className="shrink-0 text-xs font-medium tabular-nums text-[#9A7E86]">{reason.length}/70</span>
                    </div>
                  ))}
                </div>

                <p className="mt-6 text-sm text-[#6E6365]">Need a spark? <span className="font-medium text-[#C81E4C]">Tap to use</span></p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 max-w-xl">
                  {REASON_SUGGESTIONS.map((text) => (
                    <button key={text} type="button" onClick={() => handleReasonSuggestion(text)} className="rounded-xl border border-[#ECDADD] bg-white px-3 py-2.5 text-left text-sm text-[#5A4E51] transition-all hover:-translate-y-0.5 hover:border-[#E7B8C5] hover:bg-[#FFF8FA] hover:text-[#A61731]">{text}</button>
                  ))}
                </div>
                {reasonWarning && <p className="mt-3 text-sm text-[#C81E4C]" role="status" aria-live="polite">{reasonWarning}</p>}

                <div className="mt-8 border-t border-[#F0E2E6] pt-6 max-w-xl">
                  <Field label="A little love note" hint="optional">
                    <textarea className={`${inputCls} min-h-[170px] resize-y font-serif text-lg italic leading-8 tracking-wide text-[#4A2F38] placeholder:font-sans placeholder:text-base placeholder:not-italic placeholder:leading-7 placeholder:tracking-normal placeholder:text-[#B7A7AB]`} value={form.note} onChange={onChange('note')} placeholder="Write something from the heart..." maxLength={600} />
                  </Field>
                  <div className="mt-2 flex items-center justify-between text-xs text-[#9A7E86]">
                    <span>Make it yours.</span>
                    <span>{form.note.length}/600</span>
                  </div>

                  <p className="mt-5 text-sm text-[#6E6365]">Need a spark? <span className="font-medium text-[#C81E4C]">Tap to use</span></p>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {LETTER_SUGGESTIONS.map((text) => (
                      <button key={text} type="button" onClick={() => handleNoteSuggestion(text)} className="rounded-xl border border-[#ECDADD] bg-white px-3 py-2.5 text-left text-sm text-[#5A4E51] transition-all hover:-translate-y-0.5 hover:border-[#E7B8C5] hover:bg-[#FFF8FA] hover:text-[#A61731]">{text}</button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div key="step-5" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }} className="space-y-7">
                <div>
                  <p className="text-sm font-medium text-[#6E6365]">Something only the two of you share</p>
                  <p className="mt-1 text-sm text-[#8A7A7E]">Give them a nickname and a few promises for all the tomorrows ahead.</p>
                </div>

                <div className="max-w-xl">
                  <Field label="What do you call them?" hint="optional">
                    <input className={inputCls} value={form.nickname} onChange={onChange('nickname')} placeholder="e.g. my favorite person" maxLength={30} />
                  </Field>
                </div>

                <div className="max-w-xl">
                  <p className="mb-3 text-sm font-semibold text-[#5A2D3A]">Your forever promises</p>
                  <div className="flex flex-col gap-3">
                    {form.promises.map((promise, index) => (
                      <div key={index} className="flex items-center gap-2.5 rounded-xl border border-[#EBCFD7] bg-[#FFF8FA] px-3 py-2.5 transition-colors focus-within:border-[#D46A86] focus-within:bg-white sm:gap-3 sm:px-4">
                        <span className="text-lg" aria-hidden="true">{['♥', '✦', '❀', '♥', '✦'][index]}</span>
                        <input
                          type="text"
                          value={promise}
                          onChange={(e) => handlePromiseChange(index, e.target.value)}
                          maxLength={80}
                          placeholder={`Promise ${index + 1}`}
                          className="min-w-0 flex-1 bg-transparent font-serif text-base italic text-[#4A2F38] placeholder:font-sans placeholder:not-italic placeholder:text-[#B7A7AB] outline-none sm:text-lg"
                          aria-label={`Promise ${index + 1}`}
                        />
                        <span className="shrink-0 text-xs font-medium tabular-nums text-[#9A7E86]">{promise.length}/80</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="max-w-xl border-t border-[#F0E2E6] pt-6">
                  <p className="text-sm text-[#6E6365]">Need a spark? <span className="font-medium text-[#C81E4C]">Tap to use</span></p>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {PROMISE_SUGGESTIONS.map((text) => (
                      <button key={text} type="button" onClick={() => handlePromiseSuggestion(text)} className="rounded-xl border border-[#ECDADD] bg-white px-3 py-2.5 text-left text-sm text-[#5A4E51] transition-all hover:-translate-y-0.5 hover:border-[#E7B8C5] hover:bg-[#FFF8FA] hover:text-[#A61731]">{text}</button>
                    ))}
                  </div>
                  {suggestionNotice && <p className="mt-3 text-sm text-[#C81E4C]" role="status" aria-live="polite">{suggestionNotice}</p>}
                </div>
              </motion.div>
            )}

            {step === 6 && (
              <motion.div key="step-6" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }}>
                <p className="text-sm font-medium text-[#6E6365] mb-5">Record a voice note for them</p>

                <div className="max-w-xl rounded-3xl border border-[#ECD7DD] bg-gradient-to-b from-[#FFF9FA] to-[#FFF3F5] p-6 sm:p-8 shadow-[0_10px_30px_-18px_rgba(120,50,70,0.25)]">
                  <div className="flex items-center gap-4">
                    <div className={`relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full ${isRecording ? 'bg-[#FBE1E7]' : 'bg-[#FBE8ED]'} text-[#C81E4C]`}>
                      {isRecording && (
                        <span className="absolute inset-0 rounded-full border-2 border-[#E89AAF] animate-ping opacity-60" aria-hidden="true" />
                      )}
                      <svg viewBox="0 0 24 24" className="relative h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z" />
                        <path d="M19 11a7 7 0 0 1-14 0" />
                        <path d="M12 18v3" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-serif text-2xl font-bold text-[#5A2D3A]">
                        {isRecording ? 'Recording...' : voiceUrl ? 'Your voice note is ready' : 'A message in your voice'}
                      </p>
                      <p className="mt-1 text-sm text-[#7A666B]">
                        {isRecording
                          ? 'Speak from the heart. Tap stop when you are done.'
                          : voiceUrl
                            ? 'Listen back, or record again if you want to change it.'
                            : 'Say something sweet — a wish, a memory, or just “I love you”.'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-4">
                    <div className="flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 border border-[#F0DEE3]">
                      <span className={`inline-block h-2.5 w-2.5 rounded-full ${isRecording ? 'bg-[#D83A5A] animate-pulse' : voiceUrl ? 'bg-[#C07A8A]' : 'bg-[#D8C7CB]'}`} aria-hidden="true" />
                      <span className="font-mono text-lg font-semibold tabular-nums text-[#5A2D3A]">{formatDuration(recordSeconds)}</span>
                    </div>
                    {isRecording && <span className="text-xs font-medium uppercase tracking-[0.18em] text-[#C45C74]">Live</span>}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    {!isRecording ? (
                      <button
                        type="button"
                        onClick={startRecording}
                        className="inline-flex items-center gap-2 rounded-full bg-[#C81E4C] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#B01840] active:scale-95"
                      >
                        <span className="inline-block h-2.5 w-2.5 rounded-full bg-white" aria-hidden="true" />
                        {voiceUrl ? 'Record again' : 'Start recording'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="inline-flex items-center gap-2 rounded-full bg-[#5A2D3A] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#472430] active:scale-95"
                      >
                        <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-white" aria-hidden="true" />
                        Stop recording
                      </button>
                    )}

                    {voiceUrl && !isRecording && (
                      <>
                        <button
                          type="button"
                          onClick={togglePlayVoice}
                          className="inline-flex items-center gap-2 rounded-full border border-[#EBCFD7] bg-white px-5 py-3 text-sm font-semibold text-[#7A3E52] transition hover:bg-[#FFF7F9]"
                        >
                          {isPlayingVoice ? (
                            <>
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="3" height="14" rx="1" /><rect x="13" y="5" width="3" height="14" rx="1" /></svg>
                              Pause
                            </>
                          ) : (
                            <>
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10-6.5L8 5.5Z" /></svg>
                              Play
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={resetVoice}
                          className="inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-medium text-[#8A6A72] transition hover:bg-[#FBECEF] hover:text-[#A03A58]"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>

                  {recordError && (
                    <p className="mt-4 rounded-xl border border-[#F2D6DC] bg-white/70 px-4 py-3 text-sm text-[#B0465E]" role="alert">
                      {recordError}
                    </p>
                  )}

                  {voiceUrl && (
                    <audio
                      ref={audioRef}
                      src={voiceUrl}
                      className="hidden"
                      onEnded={() => setIsPlayingVoice(false)}
                      onPause={() => setIsPlayingVoice(false)}
                      onPlay={() => setIsPlayingVoice(true)}
                    />
                  )}

                  <p className="mt-6 text-xs text-[#9A7E86]">
                    Tip: keep it short and real — even 10 seconds means a lot. You can re-record anytime before locking.
                  </p>
                </div>
              </motion.div>
            )}

            {step === 7 && (
              <motion.div key="step-7" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }}>
                <p className="text-sm font-medium text-[#6E6365] mb-5">Set a secret pass so only they can open it</p>

                <div className="max-w-lg">
                  <div className="mb-5">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#8E8583]">Pass length</p>
                    <div className="inline-flex rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] p-1">
                      {[4, 6].map((len) => (
                        <button
                          key={len}
                          type="button"
                          onClick={() => handlePinLengthChange(len)}
                          className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${pinLength === len ? 'bg-[#C81E4C] text-white shadow-sm' : 'text-[#6E6365] hover:text-[#A61731]'}`}
                        >
                          {len} digits
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="relative pt-5">
                    <label htmlFor="pin" className="absolute top-0 left-0 inline-block rounded-t-lg border border-b-0 border-[#E5DFDB] bg-[#F2EDE9] px-3 py-1 text-xs font-medium text-[#C81E4C]">
                      Secret pass
                    </label>
                    <input
                      id="pin"
                      type="password"
                      inputMode="numeric"
                      autoComplete="new-password"
                      value={pin}
                      onChange={(e) => handlePinChange(e.target.value)}
                      maxLength={pinLength}
                      placeholder={'•'.repeat(pinLength)}
                      className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-center text-lg font-semibold tracking-[0.5em] text-[#1E1E1E] placeholder-[#C9BFBF] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
                    />
                  </div>
                  <p className="mt-2 text-right text-xs font-medium tabular-nums text-[#8E8583]">{pin.length}/{pinLength} digits</p>

                  <div className="relative mt-4 pt-5">
                    <label htmlFor="pinHint" className="absolute top-0 left-0 inline-block rounded-t-lg border border-b-0 border-[#E5DFDB] bg-[#F2EDE9] px-3 py-1 text-xs font-medium text-[#C81E4C]">
                      Hint <span className="font-normal text-[#8E8583]">(optional)</span>
                    </label>
                    <input
                      id="pinHint"
                      type="text"
                      value={pinHint}
                      onChange={(e) => setPinHint(e.target.value.slice(0, 60))}
                      placeholder="e.g. Our anniversary month"
                      className="w-full rounded-xl rounded-tl-none border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm sm:text-base text-[#1E1E1E] placeholder-[#9B9391] outline-none transition-colors focus:border-[#C81E4C] focus:bg-white"
                    />
                  </div>

                  <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#E7D8DA] bg-[#FBF6F7] px-4 py-3 text-sm text-[#6E6365]">
                    <span className="mt-0.5 shrink-0 text-[#C81E4C]" aria-hidden="true">
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="5" y="10" width="14" height="10" rx="2.2" />
                        <path d="M8 10V7a4 4 0 1 1 8 0v3" />
                        <circle cx="12" cy="15" r="1" fill="currentColor" stroke="none" />
                      </svg>
                    </span>
                    <p>Your gift will be locked. Only someone who enters this pass can open the surprise.</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="sticky bottom-0 z-20 -mx-8 mt-8 flex items-center justify-between gap-4 border-t border-[#EAE2DE] bg-[#FAF7F5]/95 px-8 py-4 backdrop-blur-md sm:-mx-16 sm:px-16 lg:static lg:mx-0 lg:max-w-2xl lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-6 lg:backdrop-blur-none">
          <button type="button" onClick={back} disabled={step === 1 || isSaving} className="inline-flex items-center gap-2 rounded-xl border border-[#E8DFDC] bg-white/70 px-4 py-3 text-sm font-medium text-[#6E6365] transition-all hover:border-[#E7B8C5] hover:text-[#A61731] disabled:cursor-not-allowed disabled:opacity-40 lg:rounded-none lg:border-0 lg:bg-transparent lg:px-0 lg:py-0 lg:hover:border-0 lg:hover:bg-transparent lg:hover:text-[#1E1E1E]">← Back</button>
          <div className="flex flex-col items-end gap-2">
            {saveError && <p className="text-sm font-medium text-[#C81E4C]" role="alert">{saveError}</p>}
            <button
              type="button"
              onClick={next}
              disabled={!canContinue || isSaving}
              className={`inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold shadow-sm transition-all active:scale-95 ${canContinue && !isSaving ? 'bg-[#C81E4C] text-white hover:bg-[#B01840]' : 'bg-[#E5E0DD] text-[#9E9795] cursor-not-allowed'}`}
            >
              <span>{isSaving ? 'Locking...' : step === 7 ? 'Lock the gift' : 'Next'}</span>
              {!isSaving && <span aria-hidden="true">{step === 7 ? '🔒' : '→'}</span>}
            </button>
          </div>
        </div>
      </main>
      <SealLoader
        isOpen={sealOpen}
        progress={sealProgress}
        isDone={sealDone}
        doneSubText="Your anniversary gift is now locked with love."
        securingSubText="Securing your secret password..."
        lockingSubText="Locking your anniversary surprise safely..."
      />
    </div>
  )
}

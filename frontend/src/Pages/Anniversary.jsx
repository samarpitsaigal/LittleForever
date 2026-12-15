import { useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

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
  { num: '03', label: 'From your heart' },
]

const STEP_META = {
  1: { heading: 'Make it personal', sub: 'Fill in the details you want to remember forever.' },
  2: { heading: 'Save your favorite moments', sub: 'Add memory photos and a before & after comparison.' },
  3: { heading: 'Words straight from your heart', sub: 'Share 5 reasons and a little note from the heart.' },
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

export default function Anniversary() {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    couple: '',
    partner: '',
    date: '',
    years: '',
    title: '',
    note: '',
    reasons: ['', '', '', '', ''],
  })
  const [reasonWarning, setReasonWarning] = useState('')
  const [memories, setMemories] = useState([])
  const [beforeSrc, setBeforeSrc] = useState('')
  const [afterSrc, setAfterSrc] = useState('')

  const heading = useMemo(() => {
    const a = form.couple.trim()
    const b = form.partner.trim()
    if (a && b) return `${a} & ${b}`
    if (a || b) return a || b
    return 'Your love story'
  }, [form.couple, form.partner])

  const meta = STEP_META[step] || STEP_META[1]
  const onChange = (key) => (e) => setForm((p) => ({ ...p, [key]: e.target.value }))

  const handleReasonChange = (index, value) => {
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
    setReasonWarning('')
    setForm((p) => {
      const reasons = [...p.reasons]
      reasons[emptyIndex] = text
      return { ...p, reasons }
    })
  }

  const handleNoteSuggestion = (text) => {
    setForm((p) => ({ ...p, note: text.slice(0, 600) }))
  }

  const onMemories = async (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    const next = []
    for (const file of files.slice(0, 12 - memories.length)) {
      // eslint-disable-next-line no-await-in-loop
      const src = await fileToDataUrl(file)
      next.push({ id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`, src, name: file.name })
    }
    setMemories((prev) => [...prev, ...next].slice(0, 12))
    e.target.value = ''
  }

  const removeMemory = (id) => setMemories((prev) => prev.filter((m) => m.id !== id))
  const onBefore = async (e) => { const f = e.target.files?.[0]; if (f) setBeforeSrc(await fileToDataUrl(f)) }
  const onAfter = async (e) => { const f = e.target.files?.[0]; if (f) setAfterSrc(await fileToDataUrl(f)) }

  const goStep = (n) => setStep(n)
  const next = () => setStep((p) => Math.min(3, p + 1))
  const back = () => setStep((p) => Math.max(1, p - 1))

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FAF7F5] text-[#1E1E1E]">
      <aside className="relative lg:col-span-5 bg-gradient-to-b from-[#F5DCE3] via-[#F7E6EA] to-[#F9F3F2] px-8 py-10 sm:px-12 sm:py-12 flex flex-col justify-between overflow-hidden border-b lg:border-b-0 lg:border-r border-[#EDE3E4]">
        <div className="pointer-events-none absolute -left-10 top-24 h-40 w-40 rounded-full bg-white/30 blur-2xl" />
        <div className="pointer-events-none absolute right-6 bottom-24 h-32 w-32 rounded-full bg-[#F3C9D4]/40 blur-2xl" />
        <FloatingLove />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/75 backdrop-blur-xs px-3.5 py-1.5 text-xs font-medium text-[#5A4E51] shadow-2xs">
            <span className="text-[#A81C34]" aria-hidden="true">❤</span>
            <span>Anniversary</span>
          </div>

          <div className="mt-8 flex items-baseline gap-1.5">
            <span className="font-serif text-7xl sm:text-8xl font-bold tracking-tight text-[#A61731] leading-none">
              {String(step).padStart(2, '0')}
            </span>
            <span className="text-sm font-medium text-[#8C7B7E]">/ 03</span>
          </div>

          <h1 className="mt-5 font-serif text-3xl sm:text-4xl font-bold text-[#1E1E1E] tracking-tight">
            {meta.heading}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#6E6365]">{meta.sub}</p>

          <div className="mt-8 rounded-2xl border border-white/70 bg-white/60 p-4 backdrop-blur-sm">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B35A72]">Preview</p>
            <p className="mt-2 font-serif text-2xl font-bold text-[#2B1D21]">{heading}</p>
            <p className="mt-1 text-sm text-[#7A666B]">
              {form.years ? `${form.years} beautiful years together` : 'A milestone worth celebrating'}
              {form.date ? ` • ${form.date}` : ''}
            </p>
          </div>
        </div>

        <nav aria-label="Progress" className="relative z-10 mt-12 pt-4">
          <ul className="divide-y divide-[#E7D8DA]">
            {STEPS.map((s, idx) => {
              const n = idx + 1
              const active = n === step
              const done = n < step
              return (
                <li key={s.num}>
                  <button type="button" onClick={() => goStep(n)} className="flex w-full items-center gap-4 py-3 text-left text-xs sm:text-sm">
                    <span className={`font-semibold tracking-wider ${active ? 'text-[#A61731]' : done ? 'text-[#C07A8A]' : 'text-[#B5A9AB]'}`}>{s.num}</span>
                    <span className={`${active ? 'font-semibold text-[#1E1E1E]' : done ? 'font-medium text-[#7A5C64]' : 'font-normal text-[#A89D9F]'}`}>{s.label}</span>
                    {done && <span className="ml-auto text-xs text-[#C07A8A]">✓</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </aside>

      <main className="lg:col-span-7 flex flex-col justify-between px-8 py-10 sm:px-16 sm:py-12">
        <div className="max-w-2xl w-full pt-2">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="step-1" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }}>
                <p className="text-sm font-medium text-[#6E6365] mb-5">Tell us about your anniversary</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Your name"><input className={inputCls} value={form.couple} onChange={onChange('couple')} placeholder="e.g. Aanya" /></Field>
                  <Field label="Partner's name"><input className={inputCls} value={form.partner} onChange={onChange('partner')} placeholder="e.g. Rohan" /></Field>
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
                    <button type="button" onClick={() => { setBeforeSrc(''); setAfterSrc(''); }} className="rounded-full border border-[#EBCFD7] bg-white px-5 py-2.5 text-sm font-semibold text-[#7A4355] transition hover:bg-[#FFF7F9]">Clear comparison</button>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="step-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35 }}>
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
          </AnimatePresence>
        </div>

        <div className="mt-12 flex max-w-2xl items-center justify-between gap-4 border-t border-[#EAE2DE] pt-8">
          <button type="button" onClick={back} disabled={step === 1} className="text-sm font-medium text-[#6E6365] transition-colors hover:text-[#1E1E1E] disabled:cursor-not-allowed disabled:opacity-40">← Back</button>
          <div className="flex items-center gap-3">
            {step === 3 ? (
              <span className="text-sm font-medium text-[#A03A58]">All set — your anniversary page is ready ✨</span>
            ) : (
              <button type="button" onClick={next} className="inline-flex items-center gap-2 rounded-full bg-[#C81E4C] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#B01840] active:scale-95">Next <span aria-hidden="true">→</span></button>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

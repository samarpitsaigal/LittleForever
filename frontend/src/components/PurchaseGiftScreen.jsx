import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { API_BASE } from '../api/birthday'
import {
  getPublicSettings,
  createPaymentOrder,
  verifyPayment,
  reportPaymentFailure,
  qrConfirm,
} from '../api/payments'

const RAZORPAY_SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js'

function loadRazorpay() {
  if (typeof window === 'undefined') return Promise.resolve(false)
  if (window.Razorpay) return Promise.resolve(true)
  return new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true })
      existing.addEventListener('error', () => resolve(false), { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = RAZORPAY_SCRIPT
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

function formatPrice(amount, currency = 'INR') {
  const n = Number(amount)
  if (!Number.isFinite(n)) return ''
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n)
  } catch {
    return `Rs. ${n}`
  }
}

function GiftIllustration() {
  return (
    <motion.svg
      viewBox="0 0 120 120"
      className="h-24 w-24 drop-shadow-[0_14px_24px_rgba(166,23,49,0.32)]"
      aria-hidden="true"
      animate={{ y: [0, -5, 0], rotate: [0, -2, 2, 0] }}
      transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
    >
      <defs>
        <linearGradient id="pg-body" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E86A8A" />
          <stop offset="55%" stopColor="#C81E4C" />
          <stop offset="100%" stopColor="#9E1239" />
        </linearGradient>
        <linearGradient id="pg-lid" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F9A8BF" />
          <stop offset="60%" stopColor="#E86A8A" />
          <stop offset="100%" stopColor="#C81E4C" />
        </linearGradient>
        <linearGradient id="pg-ribbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FBE0B4" />
          <stop offset="50%" stopColor="#E8B07A" />
          <stop offset="100%" stopColor="#D68C5E" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="104" rx="36" ry="7" fill="#A61731" opacity="0.16" />
      <rect x="24" y="54" width="72" height="44" rx="7" fill="url(#pg-body)" />
      <rect x="24.8" y="54.8" width="70.4" height="42.4" rx="6.2" fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.5" />
      <rect x="52" y="54" width="16" height="44" fill="url(#pg-ribbon)" />
      <rect x="18" y="42" width="84" height="16" rx="5" fill="url(#pg-lid)" />
      <rect x="18.8" y="42.8" width="82.4" height="14.4" rx="4.2" fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.5" />
      <rect x="52" y="42" width="16" height="16" fill="url(#pg-ribbon)" />
      <path d="M59 41 C51 40 39 33 39 24 C39 18 46 17 51 22 C55 26 58 34 59 41 Z" fill="url(#pg-ribbon)" stroke="#C77C50" strokeWidth="1.2" />
      <path d="M61 41 C69 40 81 33 81 24 C81 18 74 17 69 22 C65 26 62 34 61 41 Z" fill="url(#pg-ribbon)" stroke="#C77C50" strokeWidth="1.2" />
      <ellipse cx="60" cy="41" rx="6.5" ry="5" fill="#FBE0B4" stroke="#C77C50" strokeWidth="1.2" />
      {[
        { x: 12, y: 28, s: 1 },
        { x: 104, y: 32, s: 0.85 },
        { x: 102, y: 82, s: 0.7 },
        { x: 16, y: 84, s: 0.75 },
      ].map((sp, i) => (
        <g key={i} transform={`translate(${sp.x} ${sp.y}) scale(${sp.s})`}>
          <path
            d="M0 -6 L1.4 -1.4 L6 0 L1.4 1.4 L0 6 L-1.4 1.4 L-6 0 L-1.4 -1.4 Z"
            fill={i % 2 === 0 ? '#E8B07A' : '#E86A8A'}
            opacity="0.85"
          />
        </g>
      ))}
    </motion.svg>
  )
}

function resolveQrUrl(qrImageUrl) {
  const raw = String(qrImageUrl || '/qr/payment-qr.png').trim()
  if (/^https?:\/\//i.test(raw)) return raw
  // /qr/... lives in frontend/public; /uploads/... is served by the backend.
  if (/^\/uploads\//i.test(raw)) return `${API_BASE}${raw}`
  return raw.startsWith('/')
    ? `${window.location.origin}${raw}`
    : `${window.location.origin}/${raw}`
}

function qrCandidates(qrImageUrl) {
  const raw = String(qrImageUrl || '/qr/payment-qr.png').trim()
  const base = raw.replace(/\.(png|jpe?g|webp)$/i, '')
  return [raw, `${base}.png`, `${base}.jpg`, `${base}.jpeg`, `${base}.webp`].filter(
    (url, i, arr) => arr.indexOf(url) === i
  )
}

function QrScanner({ src, price }) {
  const candidates = useMemo(() => qrCandidates(src), [src])
  const [attempt, setAttempt] = useState(0)
  const currentSrc = candidates[attempt] || ''
  const exhausted = attempt >= candidates.length

  return (
    <div className="relative mx-auto mt-6 w-full max-w-[280px]">
      <div className="relative overflow-hidden rounded-[1.5rem] border border-[#F0D6DF] bg-[#FFF9FA] p-4 shadow-[0_16px_40px_-24px_rgba(166,23,49,0.5)]">
        <div className="relative mx-auto aspect-square w-full max-w-[220px] overflow-hidden rounded-xl bg-white">
          {currentSrc && !exhausted ? (
            <img
              key={currentSrc}
              src={currentSrc}
              alt="Payment QR code"
              onError={() => setAttempt((a) => a + 1)}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center text-xs text-[#8A747A]">
              <span className="text-3xl" aria-hidden="true">📱</span>
              <p className="mt-2 font-semibold text-[#A61731]">QR not uploaded yet</p>
              <p className="mt-1">Drop payment-qr.png in frontend/public/qr or upload it in the admin panel</p>
            </div>
          )}

          {/* Scanner corners + moving scan line */}
          <span className="pointer-events-none absolute left-2 top-2 h-6 w-6 rounded-tl-lg border-l-[3px] border-t-[3px] border-[#C81E4C]" />
          <span className="pointer-events-none absolute right-2 top-2 h-6 w-6 rounded-tr-lg border-r-[3px] border-t-[3px] border-[#C81E4C]" />
          <span className="pointer-events-none absolute bottom-2 left-2 h-6 w-6 rounded-bl-lg border-b-[3px] border-l-[3px] border-[#C81E4C]" />
          <span className="pointer-events-none absolute bottom-2 right-2 h-6 w-6 rounded-br-lg border-b-[3px] border-r-[3px] border-[#C81E4C]" />
          {!exhausted && (
            <motion.span
              className="pointer-events-none absolute inset-x-3 h-[2px] bg-gradient-to-r from-transparent via-[#C81E4C] to-transparent shadow-[0_0_12px_2px_rgba(200,30,76,0.55)]"
              animate={{ top: ['8%', '92%', '8%'] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
        </div>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#A86A7A]">
          Scan &amp; pay {price}
        </p>
      </div>
    </div>
  )
}

export default function PurchaseGiftScreen({ giftId, ownerToken, recipientName, senderName, onBack }) {
  const [settings, setSettings] = useState(null)
  const [loadingSettings, setLoadingSettings] = useState(true)
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState('')
  const [shareUrl, setShareUrl] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let active = true
    getPublicSettings()
      .then((data) => {
        if (active) setSettings(data)
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load price. Please refresh.')
      })
      .finally(() => {
        if (active) setLoadingSettings(false)
      })
    return () => {
      active = false
    }
  }, [])

  const displayPrice = useMemo(() => {
    if (!settings) return ''
    const price = settings.discountedPrice != null ? settings.discountedPrice : settings.giftPrice
    return formatPrice(price, settings.currency || 'INR')
  }, [settings])

  const originalPrice = useMemo(() => {
    if (!settings || settings.discountedPrice == null) return ''
    return formatPrice(settings.giftPrice, settings.currency || 'INR')
  }, [settings])

  const whatsappHref = useMemo(() => {
    if (!shareUrl) return '#'
    const name = recipientName ? ` for ${recipientName}` : ''
    const text =
      `I made something special${name} on LittleForever 💝\n` +
      `Open your surprise here: ${shareUrl}\n` +
      `(You'll need the secret pass to unlock it.)`
    return `https://wa.me/?text=${encodeURIComponent(text)}`
  }, [shareUrl, recipientName])

  const handleCopy = async () => {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Could not copy automatically. Please select and copy the link manually.')
    }
  }

  const isQrMode = settings?.paymentMode === 'qr'

  const handleQrConfirm = async () => {
    setError('')
    if (!giftId || !ownerToken) {
      setError('Your gift session has expired. Please go back and create the gift again.')
      return
    }
    setPaying(true)
    try {
      const result = await qrConfirm(giftId, ownerToken)
      if (!result?.shareUrl) {
        throw new Error('Could not generate the share link. Please try again.')
      }
      setShareUrl(result.shareUrl)
    } catch (err) {
      setError(err?.message || 'Could not confirm payment. Please try again.')
    } finally {
      setPaying(false)
    }
  }

  const handleBuy = async () => {
    if (isQrMode) {
      await handleQrConfirm()
      return
    }
    setError('')
    if (!giftId || !ownerToken) {
      setError('Your gift session has expired. Please go back and create the gift again.')
      return
    }
    if (!settings?.purchasesEnabled) {
      setError('Purchases are currently disabled. Please try again later.')
      return
    }

    setPaying(true)
    try {
      const order = await createPaymentOrder({ giftId, giftType: 'birthday' }, ownerToken)
      if (order?.alreadyPaid && order?.shareUrl) {
        setShareUrl(order.shareUrl)
        return
      }

      const ok = await loadRazorpay()
      if (!ok || !window.Razorpay) {
        throw new Error('Could not load Razorpay checkout. Please check your connection and try again.')
      }

      await new Promise((resolve, reject) => {
        let settled = false
        const done = (fn, value) => {
          if (settled) return
          settled = true
          fn(value)
        }

        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'LittleForever',
          description: `A special gift${recipientName ? ` for ${recipientName}` : ''}`,
          order_id: order.orderId,
          prefill: { name: senderName || '' },
          notes: order.notes || {},
          theme: { color: '#C81E4C' },
          modal: {
            ondismiss: () => {
              reportPaymentFailure(
                { razorpay_order_id: order.orderId, reason: 'Checkout closed by user' },
                ownerToken
              ).catch(() => {})
              done(reject, new Error('Payment was cancelled. You can try again when you are ready.'))
            },
          },
          handler: (response) => {
            verifyPayment(
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                giftId,
              },
              ownerToken
            )
              .then((verified) => {
                if (!verified?.shareUrl) {
                  throw new Error('Payment verified but the share link could not be created. Please contact support.')
                }
                setShareUrl(verified.shareUrl)
                done(resolve)
              })
              .catch((err) => done(reject, err))
          },
        })

        rzp.on('payment.failed', (resp) => {
          const reason = resp?.error?.description || 'Payment failed'
          reportPaymentFailure({ razorpay_order_id: order.orderId, reason }, ownerToken).catch(() => {})
          done(reject, new Error(reason))
        })

        rzp.open()
      })
    } catch (err) {
      setError(err?.message || 'Payment could not be completed. Please try again.')
    } finally {
      setPaying(false)
    }
  }

  if (shareUrl) {
    return (
      <div className="mx-auto w-full max-w-2xl px-1">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-white/85 p-7 text-center shadow-[0_30px_80px_-30px_rgba(166,23,49,0.45)] backdrop-blur-sm sm:p-10"
        >
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#F7D9B8]/70 blur-2xl" />
          <div className="pointer-events-none absolute -left-10 -bottom-10 h-36 w-36 rounded-full bg-[#F3C9D4]/70 blur-2xl" />

          <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#FFF1D8] via-[#F7C9D6] to-[#EFA9BF] shadow-lg">
            <span className="text-4xl" aria-hidden="true">💝</span>
          </div>

          <p className="relative mt-5 text-[11px] font-semibold uppercase tracking-[0.35em] text-[#A61731]">
            Payment successful
          </p>
          <h2 className="relative mt-3 font-serif text-3xl font-bold tracking-tight text-[#A61731] sm:text-5xl">
            Your gift is ready to share
          </h2>
          <p className="relative mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#6E6365] sm:text-base">
            This private link is the only way to open the gift. Share it with someone special — they’ll need the secret pass to unlock it.
          </p>

          <div className="relative mt-7 rounded-2xl border border-[#F0D6DF] bg-[#FFF9FA] p-3 text-left sm:p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A86A7A]">Your private link</p>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                readOnly
                value={shareUrl}
                onFocus={(e) => e.target.select()}
                className="min-w-0 flex-1 rounded-xl border border-[#ECD7DD] bg-white px-3 py-3 text-sm text-[#5A3E46] outline-none"
                aria-label="Shareable gift link"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center rounded-xl bg-[#C81E4C] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#AE1840]"
              >
                {copied ? 'Copied!' : 'Copy link'}
              </button>
            </div>
          </div>

          <div className="relative mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F9D5A] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#18834B] sm:w-auto"
            >
              <span aria-hidden="true">💬</span> Share on WhatsApp
            </a>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E7C9D0] bg-white px-6 py-3.5 text-sm font-semibold text-[#A61731] transition hover:bg-[#FFF6F8] sm:w-auto"
              >
                Back to the animation
              </button>
            )}
          </div>

          <p className="relative mt-5 text-xs text-[#8A747A]">
            Keep this link safe. Anyone with the link and the correct password can view the gift.
          </p>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-1">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-white/80 p-7 text-center shadow-[0_30px_80px_-30px_rgba(166,23,49,0.45)] backdrop-blur-sm sm:p-10"
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#F7D9B8]/70 blur-2xl" />
        <div className="pointer-events-none absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-[#F3C9D4]/70 blur-2xl" />
        <div
          className="pointer-events-none absolute inset-x-10 top-0 h-[2px] rounded-b-full"
          style={{ background: 'linear-gradient(90deg, transparent, #E86A8A, #E8B07A, transparent)' }}
        />

        <div className="relative mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-[#FFF3E2] via-[#F9D7E0] to-[#F3B7C8] shadow-[0_16px_40px_-12px_rgba(200,30,76,0.45)]">
          <GiftIllustration />
        </div>

        <p className="relative mt-4 text-[11px] font-semibold uppercase tracking-[0.35em] text-[#A61731]">
          One last step
        </p>
        <h2 className="relative mt-3 font-serif text-3xl font-bold tracking-tight text-[#A61731] sm:text-5xl">
          {' your soecial gift is ready'}
        </h2>
        <p className="relative mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#6E6365] sm:text-base">
          {'make this moment unforgettble, purchase your gift and share it with someone special.'}
        </p>

        <div className="relative mx-auto mt-7 max-w-sm rounded-2xl border border-[#F0DCE1] bg-gradient-to-b from-[#FFF9FA] to-[#FFF4EE] px-5 py-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A86A7A]">Gift price</p>
          <div className="mt-2 flex items-end justify-center gap-3">
            <span className="font-serif text-4xl font-bold text-[#C81E4C]">
              {loadingSettings ? '...' : (displayPrice || '—')}
            </span>
            {originalPrice && <span className="mb-1 text-base text-[#A89A9D] line-through">{originalPrice}</span>}
          </div>
          <p className="mt-2 text-xs text-[#8A747A]">
            {isQrMode
              ? 'Scan the QR below to pay. Tap the button once your payment is done to generate your private share link.'
              : 'Secure payment via Razorpay. Your private share link is generated only after successful payment.'}
          </p>
        </div>

        {isQrMode && (
          <QrScanner
            key={resolveQrUrl(settings?.qrImageUrl)}
            src={resolveQrUrl(settings?.qrImageUrl)}
            price={displayPrice || 'the gift price'}
          />
        )}

        {error && (
          <p
            className="relative mt-4 rounded-xl border border-[#F2D4DA] bg-[#FFF5F7] px-4 py-3 text-sm text-[#B42346]"
            role="alert"
          >
            {error}
          </p>
        )}

        <div className="relative mt-7 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={handleBuy}
            disabled={paying || loadingSettings || !settings?.purchasesEnabled}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C81E4C] px-8 py-4 text-base font-semibold text-white shadow-[0_14px_30px_-12px_rgba(200,30,76,0.7)] transition hover:bg-[#AE1840] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {paying
              ? (isQrMode ? 'Generating your link...' : 'Opening secure checkout...')
              : (isQrMode ? "I've paid — generate link" : 'Buy now & generate link')}
            {!paying && <span aria-hidden="true">→</span>}
          </button>
          {!loadingSettings && settings && !settings.purchasesEnabled && (
            <p className="text-sm text-[#8A747A]">Purchases are temporarily unavailable.</p>
          )}
        </div>

        <p className="relative mt-5 text-xs text-[#8A747A]">
          You can preview the full animation now. The shareable link is created only after payment is confirmed.
        </p>
      </motion.div>
    </div>
  )
}

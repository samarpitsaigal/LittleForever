import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Gift,
  Infinity as InfinityIcon,
  Lock,
  MessageCircle,
  Music,
  Play,
  ShieldCheck,
  Star,
  Zap,
} from 'lucide-react'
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
  if (/^(https?:\/\/|data:image\/)/i.test(raw)) return raw
  // /qr/... lives in frontend/public; /uploads/... is served by the backend.
  if (/^\/uploads\//i.test(raw)) return `${API_BASE}${raw}`
  return raw.startsWith('/')
    ? `${window.location.origin}${raw}`
    : `${window.location.origin}/${raw}`
}

function qrCandidates(qrImageUrl) {
  const raw = String(qrImageUrl || '/qr/payment-qr.png').trim()
  if (/^data:image\//i.test(raw)) return [raw]
  const base = raw.replace(/\.(png|jpe?g|webp)$/i, '')
  const staticFallbacks = ['/qr/payment-qr.png', '/qr/payment-qr.jpeg'].map(
    (p) => `${window.location.origin}${p}`
  )
  return [raw, `${base}.png`, `${base}.jpg`, `${base}.jpeg`, `${base}.webp`, ...staticFallbacks].filter(
    (url, i, arr) => arr.indexOf(url) === i
  )
}

function QrScanner({ src, price }) {
  const candidates = useMemo(() => qrCandidates(src), [src])
  const [attempt, setAttempt] = useState(0)
  const currentSrc = candidates[attempt] || ''
  const exhausted = attempt >= candidates.length

  return (
    <div className="flex flex-col items-center">
      <div className="relative p-3 border-2 border-[#8d2448]/80 rounded-2xl bg-white shadow-sm">
        <div className="relative h-44 w-44 overflow-hidden rounded-xl bg-white">
          {currentSrc && !exhausted ? (
            <img
              key={currentSrc}
              src={currentSrc}
              alt="UPI QR Code"
              onError={() => setAttempt((a) => a + 1)}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center px-3 text-center text-[11px] text-[#8A747A]">
              <span className="text-2xl" aria-hidden="true">📱</span>
              <p className="mt-2 font-semibold text-[#8d2448]">QR not uploaded yet</p>
              <p className="mt-1">Add payment-qr.png in frontend/public/qr or upload in admin</p>
            </div>
          )}
          {!exhausted && (
            <motion.span
              className="pointer-events-none absolute inset-x-2 h-[2px] bg-gradient-to-r from-transparent via-[#C81E4C] to-transparent shadow-[0_0_10px_2px_rgba(200,30,76,0.5)]"
              animate={{ top: ['6%', '94%', '6%'] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
        </div>
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[#8d2448] px-3.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-white shadow">
          PAY {price}
        </div>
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

  const currency = settings?.currency || 'INR'
  const isQrMode = settings?.paymentMode === 'qr'

  const pricing = useMemo(() => {
    if (!settings) return null
    const regular = Number(settings.giftPrice) || 0
    const discounted = settings.discountedPrice != null ? Number(settings.discountedPrice) : null
    const total = discounted != null ? discounted : regular
    const offAmount = discounted != null ? Math.max(0, regular - discounted) : 0
    const offPercent = discounted != null && regular > 0 ? Math.round((offAmount / regular) * 100) : 0
    return {
      regular: formatPrice(regular, currency),
      total: formatPrice(total, currency),
      offAmount: formatPrice(offAmount, currency),
      offPercent,
      hasDiscount: discounted != null && offAmount > 0,
    }
  }, [settings, currency])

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
          theme: { color: '#8d2448' },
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

  const priceText = loadingSettings ? '...' : (pricing?.total || '—')

  if (shareUrl) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#fff5f6] via-[#fffafa] to-[#fceef2] font-sans text-gray-800">
        <CheckoutHeader isQrMode={isQrMode} />
        <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-14">
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-3xl border border-rose-200/70 bg-white p-6 text-center shadow-xl shadow-rose-100/60 sm:p-10"
          >
            <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#F7D9B8]/60 blur-2xl" />
            <div className="pointer-events-none absolute -left-12 -bottom-12 h-40 w-40 rounded-full bg-[#F3C9D4]/60 blur-2xl" />

            <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#FFF1D8] via-[#F7C9D6] to-[#EFA9BF] shadow-lg">
              <Gift className="h-8 w-8 text-[#8d2448]" />
            </div>

            <p className="relative mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              Payment confirmed
            </p>
            <h2 className="relative mt-2 font-serif text-2xl font-bold text-[#8d2448] sm:text-4xl">
              Your gift is ready to share
            </h2>
            <p className="relative mx-auto mt-3 max-w-md text-sm leading-relaxed text-gray-600">
              This private link is the only way to open the gift. Share it with someone special — they’ll need the secret pass to unlock it.
            </p>

            <div className="relative mt-7 rounded-2xl border border-rose-100 bg-rose-50/60 p-4 text-left">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8d2448]">Your private link</p>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.target.select()}
                  className="min-w-0 flex-1 rounded-xl border border-rose-200 bg-white px-3 py-3 text-sm text-gray-700 outline-none"
                  aria-label="Shareable gift link"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#b4436c] to-[#8d2448] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:from-[#a1375d] hover:to-[#781d3c]"
                >
                  <Copy className="h-4 w-4" />
                  {copied ? 'Copied!' : 'Copy link'}
                </button>
              </div>
            </div>

            <div className="relative mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1ebe5d] sm:w-auto"
              >
                <MessageCircle className="h-4 w-4 fill-current" />
                Share on WhatsApp
              </a>
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-6 py-3.5 text-sm font-semibold text-[#8d2448] transition hover:bg-rose-50 sm:w-auto"
                >
                  Back to the animation
                </button>
              )}
            </div>

            <p className="relative mt-5 text-xs text-gray-500">
              Keep this link safe. Anyone with the link and the correct password can view the gift.
            </p>
          </motion.div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fff5f6] via-[#fffafa] to-[#fceef2] font-sans text-gray-800">
      <CheckoutHeader isQrMode={isQrMode} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-10">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Column: Order Summary & Dynamic Gift Details */}
          <div className="lg:col-span-7">
            <h2 className="mb-4 text-xl font-bold text-gray-900 sm:text-2xl">
              Order Summary &amp; Gift Details
            </h2>

            <div className="rounded-3xl border border-rose-200/70 bg-white p-5 shadow-xl shadow-rose-100/60 sm:p-6">
              <div className="mb-4 flex items-center gap-2 text-lg font-bold text-gray-900 sm:text-xl">
                <span aria-hidden="true">🎁</span>
                <h3>Your Birthday Gift Video is Ready!</h3>
              </div>

              <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-[#8d2448]">
                One last step
              </p>
              <h4 className="mt-2 font-serif text-2xl font-bold tracking-tight text-[#8d2448] sm:text-3xl">
                {' your soecial gift is ready'}
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                {'make this moment unforgettble, purchase your gift and share it with someone special.'}
              </p>

              {/* Preview Box */}
              <div className="relative mb-5 mt-5 flex aspect-video items-center justify-center overflow-hidden rounded-2xl border border-pink-100 bg-gradient-to-r from-pink-100 via-rose-50 to-amber-50">
                <div className="flex flex-col items-center">
                  <GiftIllustration />
                  <span className="mt-1 font-serif text-sm font-semibold text-[#8d2448]">
                    {recipientName ? `Made with love for ${recipientName}` : 'A little forever surprise'}
                  </span>
                </div>
                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    aria-label="Watch the animation again"
                    className="absolute inset-0 flex items-center justify-center bg-black/10 transition-colors hover:bg-black/5"
                  >
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#e06384] to-[#8d2448] text-white shadow-lg shadow-rose-300/60">
                      <Play className="ml-1 h-7 w-7 fill-current" />
                    </span>
                  </button>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                  <p className="text-sm font-medium text-white">
                    Preview Birthday Animation{onBack ? ' · Tap to watch again' : ''}
                  </p>
                </div>
              </div>

              <ul className="mb-6 space-y-3 text-sm text-gray-700">
                <li className="flex items-center gap-3">
                  <Clock className="h-4 w-4 shrink-0 text-[#8d2448]" />
                  <span>Duration: Full interactive birthday animation</span>
                </li>
                <li className="flex items-center gap-3">
                  <Music className="h-4 w-4 shrink-0 text-[#8d2448]" />
                  <span>Background Music: Birthday Theme</span>
                </li>
                <li className="flex items-center gap-3">
                  <Zap className="h-4 w-4 shrink-0 text-amber-500" />
                  <span>Shareable via WhatsApp, Instagram, Email</span>
                </li>
                <li className="flex items-center gap-3">
                  <InfinityIcon className="h-4 w-4 shrink-0 text-[#8d2448]" />
                  <span>Lifetime Access &amp; Unlimited Views</span>
                </li>
              </ul>

              {/* Pricing Box */}
              <div className="mb-5 rounded-2xl border border-rose-100 bg-rose-50/70 p-4 sm:p-5">
                {pricing?.hasDiscount ? (
                  <div className="mb-2 flex justify-between text-sm text-gray-600">
                    <span>Regular Price:</span>
                    <span className="font-medium line-through">{pricing.regular}</span>
                  </div>
                ) : null}
                {pricing?.hasDiscount ? (
                  <div className="flex justify-between border-b border-rose-200/60 pb-3 text-sm font-medium text-[#8d2448]">
                    <span>Special Birthday Discount ({pricing.offPercent}% OFF):</span>
                    <span>-{pricing.offAmount}</span>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
                  <div>
                    <p className="text-lg font-bold text-gray-900">
                      Total Amount: {priceText}
                    </p>
                    {pricing?.hasDiscount && (
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#8d2448]">
                        ⏳ Offer reserved temporarily
                      </p>
                    )}
                  </div>
                  {pricing?.hasDiscount && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-rose-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm">
                      <Flame className="h-3.5 w-3.5 fill-current" />
                      Best Value Offer
                    </span>
                  )}
                </div>
              </div>

              {/* Rating & Review */}
              <div className="rounded-2xl border border-amber-100/80 bg-amber-50/50 p-4">
                <div className="mb-1 flex items-center gap-1.5 text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="text-xs italic text-gray-700 sm:text-sm">
                  &ldquo;Loved it! My friend cried happy tears!&rdquo;
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Payment Card */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <h2 className="mb-4 text-xl font-bold text-gray-900 sm:text-2xl">
              {isQrMode ? 'Scan QR Code to Complete Payment' : 'Complete Your Payment'}
            </h2>

            <div className="overflow-hidden rounded-3xl border border-rose-200/60 bg-white shadow-xl shadow-rose-200/40">
              <div className="bg-[#8d2448] px-6 py-5 text-center text-white">
                <h3 className="text-xl font-bold">
                  {isQrMode ? `Scan QR Code to Pay ${priceText}` : `Pay ${priceText} to Unlock Link`}
                </h3>
                <p className="mt-1 text-xs text-rose-100 sm:text-sm">
                  {isQrMode
                    ? 'Pay instantly using any UPI app on your mobile'
                    : 'Pay securely using UPI, Cards, or Netbanking via Razorpay'}
                </p>
              </div>

              <div className="p-6">
                {isQrMode ? (
                  <>
                    <QrScanner src={resolveQrUrl(settings?.qrImageUrl)} price={priceText} />

                    <div className="mt-7 flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>Verified Payment Partner: Razorpay</span>
                    </div>

                    <div className="mb-6 mt-3 flex flex-wrap items-center justify-center gap-2">
                      {['GPay', 'PhonePe', 'Paytm', 'BHIM', 'UPI'].map((app) => (
                        <span
                          key={app}
                          className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-700"
                        >
                          {app}
                        </span>
                      ))}
                    </div>

                    <div className="mb-6">
                      <h4 className="mb-2.5 text-sm font-bold text-gray-900">How to Pay</h4>
                      <ol className="list-inside list-decimal space-y-2 text-xs text-gray-600 sm:text-sm">
                        <li>Open Google Pay, PhonePe, Paytm, or BHIM on your phone.</li>
                        <li>Scan the QR code and complete the payment.</li>
                        <li>Click the button below to generate your private gift link.</li>
                      </ol>
                    </div>
                  </>
                ) : (
                  <div className="mb-6 flex flex-col items-center py-6 text-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#FFF1D8] via-[#F7C9D6] to-[#EFA9BF] shadow-lg">
                      <Lock className="h-9 w-9 text-[#8d2448]" />
                    </div>
                    <h4 className="mt-4 text-base font-bold text-gray-900">Secure Razorpay Checkout</h4>
                    <p className="mt-1 max-w-xs text-xs text-gray-600 sm:text-sm">
                      Your private share link is generated only after the payment is verified by the backend.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      {['UPI', 'Cards', 'Netbanking', 'Wallets'].map((method) => (
                        <span
                          key={method}
                          className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-700"
                        >
                          {method}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {error && (
                  <p
                    className="mb-4 rounded-xl border border-[#F2D4DA] bg-[#FFF5F7] px-4 py-3 text-sm text-[#B42346]"
                    role="alert"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleBuy}
                  disabled={paying || loadingSettings || !settings?.purchasesEnabled}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#b4436c] to-[#8d2448] px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-rose-300/50 transition-all hover:from-[#a1375d] hover:to-[#781d3c] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
                >
                  <span>
                    {paying
                      ? (isQrMode ? 'Generating your link...' : 'Opening secure checkout...')
                      : (isQrMode ? 'I Have Paid — Generate My Link' : 'Buy now & generate link')}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                {!loadingSettings && settings && !settings.purchasesEnabled && (
                  <p className="mt-3 text-center text-xs text-gray-500">Purchases are temporarily unavailable.</p>
                )}

                <p className="mt-3 text-center text-[11px] text-gray-500">
                  The link will be generated instantly after payment confirmation.
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-gray-400" />
                    <span>256-Bit SSL Encrypted &bull; Razorpay Secured</span>
                  </div>
                  {onBack && (
                    <button
                      type="button"
                      onClick={onBack}
                      className="text-[11px] font-semibold text-[#8d2448] hover:underline"
                    >
                      Watch animation again
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function CheckoutHeader({ isQrMode }) {
  return (
    <header className="sticky top-0 z-10 border-b border-pink-100 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-3 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-rose-100 p-2 text-[#8d2448]">
            <Gift className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold leading-none tracking-tight text-gray-900">LittleForever</h1>
            <p className="mt-0.5 text-[11px] text-gray-500">Create Unforgettable Birthday Surprises</p>
          </div>
        </div>

        <div className="hidden text-sm font-semibold text-gray-700 md:block">
          Payment &amp; Instant Link Delivery &bull; <span className="text-[#8d2448]">Final Step</span>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-medium text-gray-600">
          <Lock className="h-3.5 w-3.5 text-gray-500" />
          <span>{isQrMode ? 'UPI QR Payment | 24/7 Support' : 'Razorpay Secure Payment | 24/7 Support'}</span>
        </div>
      </div>
    </header>
  )
}

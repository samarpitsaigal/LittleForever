import { useCallback, useEffect, useState } from 'react'

const API_BASE = String(import.meta.env.VITE_API_BASE || 'https://littleforever-1.onrender.com').replace(/\/$/, '')

function formatMoney(amount, currency = 'INR') {
  const n = Number(amount)
  if (!Number.isFinite(n)) return '—'
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(n)
  } catch {
    return `${currency} ${n}`
  }
}

function formatDate(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return String(value)
  }
}

function resolveQrUrl(url) {
  const raw = String(url || '/qr/payment-qr.png').trim()
  if (/^https?:\/\//i.test(raw)) return raw
  if (/^\/uploads\//i.test(raw)) return `${API_BASE}${raw}`
  return raw
}

function apiFetch(path, adminKey, options = {}) {
  return fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'x-admin-key': adminKey,
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    },
  }).then(async (res) => {
    const body = await res.json().catch(() => null)
    if (!res.ok) throw new Error(body?.message || `Request failed (${res.status})`)
    return body.data
  })
}

const STATUS_STYLES = {
  paid: 'bg-[#E7F7EE] text-[#187A45]',
  created: 'bg-[#FFF5E5] text-[#9A6117]',
  attempted: 'bg-[#FFF5E5] text-[#9A6117]',
  failed: 'bg-[#FDECEF] text-[#B42346]',
  cancelled: 'bg-[#F3F0F0] text-[#6E6365]',
}

function StatusPill({ status }) {
  const key = String(status || 'created').toLowerCase()
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[key] || STATUS_STYLES.created}`}>
      {key}
    </span>
  )
}

function readSessionAdminKey() {
  try {
    return sessionStorage.getItem('lf_admin_key') || ''
  } catch {
    return ''
  }
}

export default function App() {
  const [keyInput, setKeyInput] = useState(readSessionAdminKey)
  const [activeKey, setActiveKey] = useState(readSessionAdminKey)
  const [authError, setAuthError] = useState('')
  const [loadingAuth, setLoadingAuth] = useState(false)

  const [settings, setSettings] = useState(null)
  const [form, setForm] = useState({
    giftPrice: '',
    discountedPrice: '',
    purchasesEnabled: true,
    currency: 'INR',
    paymentMode: 'razorpay',
    qrImageUrl: '/qr/payment-qr.png',
  })
  const [payments, setPayments] = useState([])
  const [links, setLinks] = useState([])
  const [saving, setSaving] = useState(false)
  const [uploadingQr, setUploadingQr] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [loadError, setLoadError] = useState('')

  const loadAll = useCallback(async (adminKey) => {
    setLoadError('')
    try {
      const [s, p, l] = await Promise.all([
        apiFetch('/api/admin/settings', adminKey),
        apiFetch('/api/admin/payments', adminKey),
        apiFetch('/api/admin/links', adminKey),
      ])
      setSettings(s)
      setForm({
        giftPrice: String(s.giftPrice ?? ''),
        discountedPrice: s.discountedPrice == null ? '' : String(s.discountedPrice),
        purchasesEnabled: Boolean(s.purchasesEnabled),
        currency: s.currency || 'INR',
        paymentMode: s.paymentMode || 'razorpay',
        qrImageUrl: s.qrImageUrl || '/qr/payment-qr.png',
      })
      setPayments(p || [])
      setLinks(l || [])
    } catch (err) {
      setLoadError(err.message || 'Could not load admin data')
    }
  }, [])

  useEffect(() => {
    if (!activeKey) return undefined
    let active = true
    Promise.resolve().then(() => {
      if (active) loadAll(activeKey)
    })
    return () => { active = false }
  }, [activeKey, loadAll])

  const handleLogin = async (event) => {
    event.preventDefault()
    const key = keyInput.trim()
    if (!key) return
    setAuthError('')
    setLoadingAuth(true)
    try {
      await apiFetch('/api/admin/settings', key)
      setActiveKey(key)
      try {
        sessionStorage.setItem('lf_admin_key', key)
      } catch {
        /* ignore storage errors */
      }
    } catch (err) {
      setAuthError(err.message || 'Invalid admin key')
    } finally {
      setLoadingAuth(false)
    }
  }

  const handleLogout = () => {
    setActiveKey('')
    setKeyInput('')
    setSettings(null)
    setPayments([])
    setLinks([])
    try {
      sessionStorage.removeItem('lf_admin_key')
    } catch {
      /* ignore storage errors */
    }
  }

  const handleSave = async (event) => {
    event.preventDefault()
    setSaving(true)
    setSaveMessage('')
    try {
      await apiFetch('/api/admin/settings', activeKey, {
        method: 'PUT',
        body: JSON.stringify({
          giftPrice: Number(form.giftPrice),
          discountedPrice: form.discountedPrice === '' ? null : Number(form.discountedPrice),
          purchasesEnabled: form.purchasesEnabled,
          currency: form.currency,
          paymentMode: form.paymentMode,
          qrImageUrl: form.qrImageUrl,
        }),
      })
      setSaveMessage('Settings saved. New purchases will use the updated price and payment mode.')
      await loadAll(activeKey)
    } catch (err) {
      setSaveMessage(err.message || 'Could not save settings')
    } finally {
      setSaving(false)
    }
  }

  const handleQrUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploadingQr(true)
    setSaveMessage('')
    try {
      const body = new FormData()
      body.append('qr', file)
      await apiFetch('/api/admin/qr', activeKey, { method: 'POST', body })
      setSaveMessage('QR uploaded. The Buy & Create Link screen will now show this QR.')
      await loadAll(activeKey)
    } catch (err) {
      setSaveMessage(err.message || 'Could not upload QR image')
    } finally {
      setUploadingQr(false)
      event.target.value = ''
    }
  }

  const shareBase = (() => {
    try {
      return `${window.location.origin}/m/`
    } catch {
      return '/m/'
    }
  })()

  if (!activeKey) {
    return (
      <div
        className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-6 py-16"
        style={{
          background:
            'radial-gradient(circle at 16% 15%, rgba(253,214,225,0.85) 0%, transparent 42%), radial-gradient(circle at 86% 82%, rgba(253,224,196,0.8) 0%, transparent 46%), linear-gradient(160deg, #FFF8F3 0%, #FBE4EB 48%, #FAEBDD 100%)',
        }}
      >
        <div className="relative w-full max-w-md rounded-[2rem] border border-white/80 bg-white/85 p-8 text-center shadow-[0_30px_80px_-30px_rgba(166,23,49,0.4)] backdrop-blur-sm sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#FBE7D3] via-[#F7C9D6] to-[#EFA9BF] text-3xl">
            🔐
          </div>
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.35em] text-[#A61731]">LittleForever</p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-[#A61731]">Admin panel</h1>
          <p className="mt-2 text-sm text-[#6E6365]">Enter the admin key to manage pricing, QR/payments and links.</p>

          <form onSubmit={handleLogin} className="mt-7 flex flex-col gap-3 text-left">
            <input
              type="password"
              autoFocus
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Admin key"
              aria-label="Admin key"
              className="w-full rounded-xl border border-[#E5DFDB] bg-[#F5F1EE] px-4 py-3.5 text-sm text-[#1E1E1E] outline-none focus:border-[#C81E4C] focus:bg-white"
            />
            {authError && (
              <p className="text-sm font-semibold text-[#C81E4C]" role="alert">{authError}</p>
            )}
            <button
              type="submit"
              disabled={!keyInput.trim() || loadingAuth}
              className="rounded-xl bg-[#C81E4C] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#AE1840] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loadingAuth ? 'Verifying...' : 'Enter admin panel'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-b from-[#FFF8F3] via-[#FBE9EE] to-[#FAF7F5] px-4 py-6 text-[#1E1E1E] sm:px-8 sm:py-12">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#F7D9B8]/50 blur-3xl" />
      <div className="pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-[#F3C9D4]/50 blur-3xl" />

      <div className="relative mx-auto w-full max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-[#A61731]">LittleForever</p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-[#A61731] sm:text-4xl">Admin panel</h1>
            <p className="mt-1 text-xs text-[#6E6365] sm:text-sm">Pricing, payment mode, QR, payment records and generated gift links.</p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => loadAll(activeKey)}
              className="flex-1 rounded-xl border border-[#E7C9D0] bg-white/80 px-4 py-2.5 text-sm font-medium text-[#A61731] transition hover:bg-white sm:flex-none"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 rounded-xl border border-[#E7C9D0] bg-white/80 px-5 py-2.5 text-sm font-medium text-[#A61731] transition hover:bg-white sm:flex-none"
            >
              Sign out
            </button>
          </div>
        </div>

        <nav className="mt-5 flex flex-wrap gap-2 text-xs font-semibold sm:text-sm">
          {[
            { href: '#pricing', label: 'Pricing' },
            { href: '#qr', label: 'Payment QR' },
            { href: '#payments', label: 'Payments' },
            { href: '#links', label: 'Links' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full border border-[#F0D6DF] bg-white/70 px-4 py-2 text-[#A61731] transition hover:bg-white hover:shadow-sm"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {loadError && (
          <p className="mt-6 rounded-xl border border-[#F2D4DA] bg-[#FFF5F7] px-4 py-3 text-sm text-[#B42346]" role="alert">
            {loadError}
          </p>
        )}

        {/* Pricing & Payment Mode */}
        <section id="pricing" className="mt-6 scroll-mt-6 rounded-[1.5rem] border border-white/80 bg-white/85 p-5 shadow-[0_20px_60px_-30px_rgba(166,23,49,0.35)] backdrop-blur-sm sm:mt-8 sm:rounded-[1.75rem] sm:p-8">
          <h2 className="font-serif text-xl font-bold text-[#A61731] sm:text-2xl">Pricing &amp; purchase settings</h2>
          <p className="mt-1 text-sm text-[#6E6365]">All values are read dynamically from MongoDB when a new purchase starts.</p>

          <form onSubmit={handleSave} className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <label className="flex flex-col gap-2 text-sm font-medium text-[#5A4E51]">
              Regular price ({settings?.currency || 'INR'})
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.giftPrice}
                onChange={(e) => setForm((f) => ({ ...f, giftPrice: e.target.value }))}
                className="w-full min-w-0 rounded-xl border border-[#E5DFDB] bg-[#F8F4F2] px-4 py-3 text-sm outline-none focus:border-[#C81E4C] focus:bg-white"
                required
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#5A4E51]">
              Discounted price (optional)
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.discountedPrice}
                onChange={(e) => setForm((f) => ({ ...f, discountedPrice: e.target.value }))}
                placeholder="Leave blank for no discount"
                className="w-full min-w-0 rounded-xl border border-[#E5DFDB] bg-[#F8F4F2] px-4 py-3 text-sm outline-none focus:border-[#C81E4C] focus:bg-white"
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#5A4E51]">
              Currency
              <input
                type="text"
                maxLength={3}
                value={form.currency}
                onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value.toUpperCase() }))}
                className="w-full min-w-0 rounded-xl border border-[#E5DFDB] bg-[#F8F4F2] px-4 py-3 text-sm uppercase outline-none focus:border-[#C81E4C] focus:bg-white"
                required
              />
            </label>

            <label className="flex flex-col gap-2 text-sm font-medium text-[#5A4E51]">
              Payment mode
              <select
                value={form.paymentMode}
                onChange={(e) => setForm((f) => ({ ...f, paymentMode: e.target.value }))}
                className="w-full min-w-0 rounded-xl border border-[#E5DFDB] bg-[#F8F4F2] px-4 py-3 text-sm outline-none focus:border-[#C81E4C] focus:bg-white"
              >
                <option value="qr">Temporary QR (scan &amp; confirm)</option>
                <option value="razorpay">Razorpay (verified checkout)</option>
              </select>
            </label>

            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-3 rounded-xl border border-[#E5DFDB] bg-[#F8F4F2] px-4 py-3 text-sm font-medium text-[#5A4E51]">
                <input
                  type="checkbox"
                  checked={form.purchasesEnabled}
                  onChange={(e) => setForm((f) => ({ ...f, purchasesEnabled: e.target.checked }))}
                  className="h-4 w-4 accent-[#C81E4C]"
                />
                Purchases enabled
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#C81E4C] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#AE1840] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save settings'}
              </button>
              {settings && (
                <p className="text-sm text-[#8A747A]">
                  Current customer price:{' '}
                  <strong className="text-[#A61731]">
                    {formatMoney(settings.discountedPrice != null ? settings.discountedPrice : settings.giftPrice, settings.currency)}
                  </strong>
                  {' · '}Mode: <strong className="text-[#A61731]">{settings.paymentMode || 'razorpay'}</strong>
                </p>
              )}
            </div>
          </form>

          {saveMessage && (
            <p className="mt-4 rounded-xl border border-[#F0D6DF] bg-[#FFF9FA] px-4 py-3 text-sm text-[#6E4B55]" role="status">
              {saveMessage}
            </p>
          )}
        </section>

        {/* QR Image */}
        <section id="qr" className="mt-8 scroll-mt-6 rounded-[1.5rem] border border-white/80 bg-white/85 p-5 shadow-[0_20px_60px_-30px_rgba(166,23,49,0.35)] backdrop-blur-sm sm:rounded-[1.75rem] sm:p-8">
          <h2 className="font-serif text-xl font-bold text-[#A61731] sm:text-2xl">Payment QR</h2>
          <p className="mt-1 text-sm text-[#6E6365]">
            Upload a temporary QR here, or drop <code>payment-qr.png</code> in <code>frontend/public/qr/</code>.
            Switch payment mode back to Razorpay when the real integration is live.
          </p>

          <div className="mt-6 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#F0D6DF] bg-[#FFF9FA] p-3 sm:h-40 sm:w-40">
              {settings?.qrImageUrl ? (
                <img
                  src={resolveQrUrl(settings.qrImageUrl)}
                  alt="Current payment QR"
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-xs text-[#8A747A]">No QR set</span>
              )}
            </div>
            <div className="flex flex-col gap-3">
              <label className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-[#C81E4C] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#AE1840]">
                {uploadingQr ? 'Uploading...' : 'Upload QR image'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleQrUpload}
                  disabled={uploadingQr}
                  className="hidden"
                />
              </label>
              <p className="text-xs text-[#8A747A]">
                Current QR path: <span className="font-mono">{settings?.qrImageUrl || '/qr/payment-qr.png'}</span>
              </p>
            </div>
          </div>
        </section>

        {/* Payment Records */}
        <section id="payments" className="mt-8 scroll-mt-6 rounded-[1.5rem] border border-white/80 bg-white/85 p-5 shadow-[0_20px_60px_-30px_rgba(166,23,49,0.35)] backdrop-blur-sm sm:rounded-[1.75rem] sm:p-8">
          <h2 className="font-serif text-xl font-bold text-[#A61731] sm:text-2xl">Payment records</h2>
          <p className="mt-1 text-sm text-[#6E6365]">Amounts shown are the order amounts captured at checkout.</p>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#EFE1E4] text-xs uppercase tracking-wider text-[#9A7F87]">
                  <th className="py-3 pr-4">Created</th>
                  <th className="py-3 pr-4">Gift</th>
                  <th className="py-3 pr-4">Order ID</th>
                  <th className="py-3 pr-4">Payment ID</th>
                  <th className="py-3 pr-4">Method</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EAEC]">
                {payments.length === 0 && (
                  <tr><td colSpan={7} className="py-6 text-center text-[#8A747A]">No payment records yet.</td></tr>
                )}
                {payments.map((p) => (
                  <tr key={p._id} className="align-top">
                    <td className="py-3 pr-4 whitespace-nowrap text-[#6E6365]">{formatDate(p.createdAt)}</td>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-[#1E1E1E]">{p.giftId?.recipientName || '—'}</div>
                      <div className="text-xs text-[#8A747A]">from {p.giftId?.senderName || '—'}</div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#6E6365]">{p.razorpayOrderId}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-[#6E6365]">{p.razorpayPaymentId || '—'}</td>
                    <td className="py-3 pr-4 text-[#6E6365]">{p.method || 'razorpay'}</td>
                    <td className="py-3 pr-4 whitespace-nowrap font-semibold text-[#A61731]">
                      {formatMoney((Number(p.amount) || 0) / 100, p.currency)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusPill status={p.status} />
                      {p.failureReason && <div className="mt-1 max-w-[200px] text-xs text-[#B42346]">{p.failureReason}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Generated Gift Links */}
        <section id="links" className="mt-8 scroll-mt-6 rounded-[1.5rem] border border-white/80 bg-white/85 p-5 shadow-[0_20px_60px_-30px_rgba(166,23,49,0.35)] backdrop-blur-sm sm:rounded-[1.75rem] sm:p-8">
          <h2 className="font-serif text-xl font-bold text-[#A61731] sm:text-2xl">Generated gift links</h2>
          <p className="mt-1 text-sm text-[#6E6365]">Only paid, published gifts appear here.</p>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#EFE1E4] text-xs uppercase tracking-wider text-[#9A7F87]">
                  <th className="py-3 pr-4">Recipient</th>
                  <th className="py-3 pr-4">Sender</th>
                  <th className="py-3 pr-4">Public link</th>
                  <th className="py-3 pr-4">Paid</th>
                  <th className="py-3 pr-4">Published</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EAEC]">
                {links.length === 0 && (
                  <tr><td colSpan={5} className="py-6 text-center text-[#8A747A]">No published gift links yet.</td></tr>
                )}
                {links.map((g) => {
                  const url = `${shareBase}${g.shareSlug}`
                  return (
                    <tr key={g._id} className="align-top">
                      <td className="py-3 pr-4 font-medium text-[#1E1E1E]">{g.recipientName}</td>
                      <td className="py-3 pr-4 text-[#6E6365]">{g.senderName}</td>
                      <td className="py-3 pr-4">
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="break-all font-mono text-xs text-[#C81E4C] underline underline-offset-2 hover:text-[#A61731]"
                        >
                          {url}
                        </a>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap text-[#6E6365]">
                        {g.paidAmount != null ? formatMoney(g.paidAmount / 100) : '—'}
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap text-[#6E6365]">{formatDate(g.publishedAt)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}

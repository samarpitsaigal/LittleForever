import mongoose from 'mongoose'

const websiteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true, index: true },
    giftPrice: { type: Number, required: true, min: 0, default: 499 },
    discountedPrice: { type: Number, min: 0, default: null },
    purchasesEnabled: { type: Boolean, default: true },
    currency: { type: String, default: 'INR', trim: true },
    // 'razorpay' = verified Razorpay checkout/webhooks; 'qr' = temporary QR image flow.
    paymentMode: { type: String, enum: ['razorpay', 'qr'], default: 'razorpay' },
    qrImageUrl: { type: String, default: '/qr/payment-qr.png', trim: true },
    // Render has ephemeral disk, so uploaded QR bytes are persisted in MongoDB too.
    qrImageDataUrl: { type: String, default: null },
  },
  { timestamps: true }
)

websiteSettingsSchema.statics.getSingleton = async function getSingleton() {
  const existing = await this.findOne({ key: 'default' })
  if (existing) {
    let changed = false
    if (!existing.paymentMode) {
      existing.paymentMode = 'razorpay'
      changed = true
    }
    if (!existing.qrImageUrl) {
      existing.qrImageUrl = '/qr/payment-qr.png'
      changed = true
    }
    if (changed) await existing.save()
    return existing
  }
  return this.create({ key: 'default' })
}

const WebsiteSettings = mongoose.model('WebsiteSettings', websiteSettingsSchema)

export default WebsiteSettings

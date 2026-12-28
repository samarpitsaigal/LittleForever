import mongoose from 'mongoose'

const paymentSchema = new mongoose.Schema(
  {
    giftType: { type: String, enum: ['birthday'], required: true, index: true },
    giftId: { type: mongoose.Schema.Types.ObjectId, ref: 'BirthdayGift', required: true, index: true },
    method: { type: String, enum: ['razorpay', 'razorpay_qr', 'qr_manual'], default: 'razorpay', index: true },
    // Order ID is used for standard checkout payments; QR payments use razorpayQrCodeId.
    razorpayOrderId: { type: String, default: undefined },
    razorpayQrCodeId: { type: String, default: undefined },
    razorpayPaymentId: { type: String, default: '', index: true },
    razorpaySignature: { type: String, default: '' },
    amount: { type: Number, required: true, min: 0 }, // smallest currency unit (paise)
    currency: { type: String, default: 'INR' },
    status: {
      type: String,
      enum: ['created', 'attempted', 'paid', 'failed', 'cancelled'],
      default: 'created',
      index: true,
    },
    receipt: { type: String, default: '' },
    notes: { type: mongoose.Schema.Types.Mixed, default: {} },
    verifiedAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    failureReason: { type: String, default: '' },
    webhookEvents: { type: [String], default: [] },
  },
  { timestamps: true }
)

const Payment = mongoose.model('Payment', paymentSchema)

export default Payment

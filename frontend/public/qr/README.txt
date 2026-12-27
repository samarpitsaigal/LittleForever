Legacy static QR image folder (kept for reference only).

A static UPI QR cannot notify the backend when a payment succeeds, so it is
no longer used to generate gift links. All purchases now go through verified
Razorpay checkout, which prefills the exact order amount (including the UPI
QR inside checkout) and publishes the private link only after Razorpay
confirms the payment.

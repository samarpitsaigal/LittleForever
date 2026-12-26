Drop the temporary payment QR image in this folder as:

  payment-qr.png   (or .jpg / .jpeg / .webp)

The Buy & Create Link screen shows this QR inside the scanner frame when
admin paymentMode is set to "qr". You can also upload a QR from the admin
panel (POST /api/admin/qr), which overrides this public image.

Later, replace the QR flow with Razorpay by switching admin paymentMode
back to "razorpay".

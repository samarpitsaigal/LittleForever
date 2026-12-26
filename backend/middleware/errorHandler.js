import multer from 'multer'

export function notFound(req, res, next) {
  res.status(404)
  next(new Error(`Route not found - ${req.originalUrl}`))
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500
  let message = err.message || 'Server error'
  let errors

  if (err.name === 'ValidationError') {
    statusCode = 400
    errors = Object.values(err.errors).map((e) => e.message)
    message = errors[0] || 'Validation failed'
  } else if (err.name === 'CastError') {
    statusCode = 400
    message = 'Invalid id'
  } else if (err.code === 11000) {
    statusCode = 409
    const fields = Object.keys(err.keyPattern || err.keyValue || {}).join(', ')
    message = fields
      ? `A gift with this identifier already exists (${fields})`
      : 'A gift with this identifier already exists'
  } else if (err instanceof multer.MulterError) {
    statusCode = 400
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Each photo must be 5MB or smaller'
        : err.code === 'LIMIT_FILE_COUNT'
          ? 'You can upload at most 5 photos'
          : err.message
  } else if (/Only image files/i.test(message)) {
    statusCode = 400
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400
    message = 'Invalid JSON body'
  } else if (err.type === 'entity.too.large') {
    statusCode = 413
    message = 'Request body is too large'
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(process.env.NODE_ENV === 'production' ? {} : { stack: err.stack }),
  })
}

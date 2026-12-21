export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)
export const ok = (res, data) => res.json({ ok: true, data })
export const fail = (status, code, message) => Object.assign(new Error(message), { status, code })
export function errorHandler(err, req, res, _next) {
  if (
    [
      'MongoServerSelectionError',
      'MongooseServerSelectionError',
      'MongoNetworkError',
      'MongoNetworkTimeoutError',
    ].includes(err.name)
  ) {
    console.error('Database unavailable', err.name)
    return res.status(503).json({
      ok: false,
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'Database temporarily unavailable. Check your saved changes before retrying.',
      },
    })
  }
  if (err.code === 11000) err = fail(409, 'EMAIL_EXISTS', 'Email already registered')
  if (err.type === 'entity.parse.failed') err = fail(400, 'INVALID_JSON', 'Invalid JSON')
  const status = err.status || 500
  if (status >= 500) console.error('Request failed', err.name, err.status || 500)
  res.status(status).json({
    ok: false,
    error:
      status >= 500
        ? { code: 'INTERNAL', message: 'Something went wrong' }
        : { code: err.code || 'REQUEST_ERROR', message: err.message },
  })
}

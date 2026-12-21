import { randomBytes } from 'node:crypto'
import { fail } from './http.js'
import { emergencyText } from '../shared/safety.js'
const internalToken = randomBytes(32).toString('hex')
export const isInternal = (req) => req.get('x-care-internal') === internalToken
export function internalOnly(req, res, next) {
  if (!isInternal(req)) return next(fail(403, 'FORBIDDEN', 'Internal service only'))
  next()
}
// Never substitute a fixture for a missing patient record, forbidden request or failed service.
export async function internalFetch(req, path, { fallback, method = 'GET', body } = {}) {
  const parsed = new URL('/api/' + path, 'http://127.0.0.1:' + req.socket.localPort)
  const moduleId = path.split('/')[0]
  if (!/^[a-z]+$/.test(moduleId) || !parsed.pathname.startsWith('/api/' + moduleId + '/'))
    throw fail(400, 'PATH', 'Invalid service path')
  if (moduleId !== 'account' && !req.app.locals.modules?.has(moduleId)) {
    if (req.app.locals.unavailable?.has(moduleId))
      throw fail(503, 'UNAVAILABLE', 'Service could not initialize')
    if (process.env.NODE_ENV !== 'production' && fallback !== undefined)
      return structuredClone(fallback)
    throw fail(409, 'MODULE_MISSING', 'Required service is unavailable')
  }
  const response = await fetch(parsed, {
    method,
    headers: {
      authorization: req.headers.authorization,
      'x-care-internal': internalToken,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(20000),
  }).catch(() => {
    throw fail(503, 'UNAVAILABLE', 'Service unavailable. Please retry.')
  })
  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload?.ok)
    throw fail(
      response.ok ? 502 : response.status,
      payload?.error?.code || 'DEPENDENCY',
      payload?.error?.message || 'Data unavailable',
    )
  return payload.data
}
export async function patientCase(req, caseId, fallback) {
  if (!caseId) return null
  if (typeof caseId !== 'string' || !/^[-\w]{1,80}$/.test(caseId))
    throw fail(400, 'CASE_ID', 'Invalid case identifier')
  const c = await internalFetch(req, 'intake/cases/' + caseId, { fallback })
  if (c.urgency === 'emergency')
    throw fail(409, 'EMERGENCY', emergencyText[c.language] || emergencyText.en)
  return c
}

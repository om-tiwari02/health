import { randomUUID } from 'node:crypto'
import { asyncHandler, fail, ok } from './http.js'
export const id = (prefix) => prefix + '-' + randomUUID()
export function check(valid, message = 'Invalid input') {
  if (!valid) throw fail(400, 'INVALID_INPUT', message)
}
export function string(value, max = 100) {
  check(typeof value === 'string' && value.trim() && value.length <= max)
  return value.trim()
}
export function amount(value, min = 1, max = 100000000) {
  check(
    ((typeof value === 'string' && value.trim()) || typeof value === 'number') &&
      Number.isFinite(+value) &&
      +value >= min &&
      +value <= max,
    'Invalid amount',
  )
  return +value
}
export function date(value) {
  check(
    typeof value === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      !isNaN(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value,
    'Choose a valid date',
  )
  return value
}
export const today = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10)
export function found(value) {
  if (!value) throw fail(404, 'NOT_FOUND', 'Record unavailable for this account')
  return value
}
export const route = (handler) =>
  asyncHandler(async (req, res) => {
    res.set('Cache-Control', 'no-store')
    ok(res, await handler(req, req.body || {}, req.query))
  })
export function distance(lat, lng, f) {
  const rad = Math.PI / 180
  const h =
    Math.sin(((lat - f.lat) * rad) / 2) ** 2 +
    Math.cos(lat * rad) * Math.cos(f.lat * rad) * Math.sin(((lng - f.lng) * rad) / 2) ** 2
  return Math.round(127420 * Math.asin(Math.sqrt(Math.min(1, h)))) / 10
}
export const publicFields = '-_id -__v -createdAt -updatedAt -owner'

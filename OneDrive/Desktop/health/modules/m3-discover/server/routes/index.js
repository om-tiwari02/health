import { production } from '../../../../base/server/config.js'
import { fail } from '../../../../base/server/http.js'
import { Router } from 'express'
import { requireAuth, requireRole } from '../../../../base/server/auth.js'
import { directory } from '../directory.js'
import { Procedure, Facility } from '../../../../base/server/models.js'
import {
  distance,
  route,
  string,
  found,
  amount,
  check,
  publicFields,
} from '../../../../base/server/records.js'
import { internalFetch, patientCase } from '../../../../base/server/internalFetch.js'
import sampleCase from '../../mocks/patientCase.json' with { type: 'json' }
import sampleSlot from '../../mocks/slot.json' with { type: 'json' }
import Meta from '../models/DiscoverFacilityMeta.js'
const router = Router()
router.use(requireAuth, requireRole('patient'))
async function list(req, q) {
  const lat = amount(q.lat ?? 23.23, -90, 90),
    lng = amount(q.lng ?? 77.41, -180, 180)
  const c = await patientCase(req, q.caseId, sampleCase)

  const procedureId = c?.procedureId || q.procedureId
  const procedure = procedureId
    ? found(await Procedure.findOne({ procedureId: string(procedureId) }).lean())
    : null
  const specialty = procedure?.specialty || c?.specialty || q.specialty
  if (q.specialty && specialty !== q.specialty) return []
  if (production || q.mode === 'directory') {
    const partners = new Set(await Facility.distinct('facilityId', { partner: true }))
    const query = new URLSearchParams({ caseId: q.caseId || '', procedureId: procedureId || '' })
    const [{ offers }, reviews, cards] = partners.size
      ? await Promise.all([
          internalFetch(req, 'care/offers?' + query, { fallback: { offers: [] } }),
          internalFetch(req, 'care/ratings', { fallback: [] }),
          procedureId ? internalFetch(req, 'care/partner-rates', { fallback: [] }) : [],
        ])
      : [{ offers: [] }, [], []]
    return directory
      .filter((f) => !specialty || f.specialties.includes(specialty))
      .map((f) => {
        const partner = partners.has(f.facilityId)
        const review = partner && reviews.find((r) => r.facilityId === f.facilityId)
        const card = cards.find(
          (r) => r.facilityId === f.facilityId && r.procedureId === procedureId,
        )
        const prices = partner
          ? offers.filter((s) => s.facilityId === f.facilityId).map((s) => s.packagePrice)
          : []
        return {
          ...f,
          km: distance(lat, lng, f),
          rateCard: card || null,
          directory: true,
          routing: !production || Boolean(process.env.OSRM_ORIGIN),
          services: [],
          rating: review?.rating ?? null,
          reviewCount: review?.count ?? 0,
          low: prices.length ? Math.min(...prices) : null,
          high: prices.length ? Math.max(...prices) : null,
          open: partner ? Boolean(prices.length) : null,
          withinBudget: c && prices.length ? Math.min(...prices) <= c.budget : null,
          verified: partner,
        }
      })
      .filter(
        (f) =>
          (!q.distance || f.km <= amount(q.distance, 0)) &&
          (!q.q || (f.name + ' ' + f.area).toLowerCase().includes(string(q.q).toLowerCase())) &&
          (!q.maxCost || (f.low ?? f.rateCard?.price ?? Infinity) <= amount(q.maxCost, 0)) &&
          (!q.available || f.open) &&
          !q.service,
      )
      .sort((a, b) => a.km - b.km)
  }
  const query = new URLSearchParams({
    caseId: q.caseId || '',
    procedureId: procedureId ? string(procedureId) : '',
  })
  const [{ offers: slots }, catalog, metadata] = await Promise.all([
    internalFetch(req, 'care/offers?' + query, { fallback: { offers: [sampleSlot] } }),
    Facility.find(specialty ? { specialties: string(specialty) } : {}, publicFields).lean(),
    Meta.find({}).lean(),
  ])
  return catalog
    .map((f) => {
      const info = metadata.find((m) => m.facilityId === f.facilityId)
      const prices = slots.filter((s) => s.facilityId === f.facilityId).map((s) => s.packagePrice)
      return {
        ...f,
        km: distance(lat, lng, f),
        rating: info?.rating || 0,
        services: info?.services || [],
        verified: false,
        low: prices.length ? Math.min(...prices) : procedureId ? null : (info?.low ?? null),
        high: prices.length ? Math.max(...prices) : procedureId ? null : (info?.high ?? null),
        withinBudget: c && prices.length ? Math.min(...prices) <= c.budget : null,
        open: !!prices.length,
      }
    })
    .filter(
      (f) =>
        (!q.maxCost || (f.low != null && f.low <= +q.maxCost)) &&
        (!q.distance || f.km <= +q.distance) &&
        (!q.service || f.services.includes(q.service)) &&
        (!q.available || f.open) &&
        (!q.q || (f.name + ' ' + f.area).toLowerCase().includes(string(q.q).toLowerCase())),
    )
    .sort((a, b) =>
      c ? Number(b.open) - Number(a.open) || a.low - b.low || a.km - b.km : a.km - b.km,
    )
}
// The free routing service permits one request per second. Only public directory
// destinations are allowed. Forward no bearer token, user details or case data.
let nextRoute = 0
router.post(
  '/directions',
  route(async (req, b) => {
    check(b.consent === true, 'Location sharing is required for directions')
    if (production && !process.env.OSRM_ORIGIN)
      throw fail(409, 'DIRECTIONS', 'Open directions on Maps')
    const destination = found(directory.find((f) => f.facilityId === b.facilityId))
    const start = [amount(b.lng, -180, 180), amount(b.lat, -90, 90)]
      .map((n) => n.toFixed(3))
      .join(',')
    if (Date.now() < nextRoute) throw fail(429, 'ROUTE_LIMIT', 'Please wait a moment and retry')
    nextRoute = Date.now() + 1100
    try {
      const url =
        (production ? process.env.OSRM_ORIGIN : 'https://router.project-osrm.org') +
        '/route/v1/driving/' +
        start +
        ';' +
        destination.lng +
        ',' +
        destination.lat +
        '?overview=false&steps=false'
      const response = await fetch(url, {
        signal: AbortSignal.timeout(7500),
        redirect: 'error',
        headers: { 'User-Agent': 'CareNav/1.0' },
      })
      const route = response.ok ? (await response.json()).routes?.[0] : null
      if (Number.isFinite(route?.distance) && Number.isFinite(route?.duration))
        return {
          km: Math.round(route.distance / 100) / 10,
          minutes: Math.ceil(route.duration / 60),
        }
    } catch {
      /* Offer the external directions link if the routing service is offline. */
    }
    throw fail(503, 'ROUTE_UNAVAILABLE', 'Road estimate unavailable. Open directions on Maps.')
  }),
)
router.get(
  '/facilities',
  route((req, b, q) => list(req, q)),
)
router.get(
  '/facilities/:id',
  route(async (req, b, q) =>
    found((await list(req, q)).find((f) => f.facilityId === req.params.id)),
  ),
)
router.post(
  '/compare',
  route(async (req, b) => {
    check(
      Array.isArray(b.facilityIds) &&
        new Set(b.facilityIds).size === b.facilityIds.length &&
        b.facilityIds.length >= 2 &&
        b.facilityIds.length <= 4,
    )
    const all = await list(req, b)
    return b.facilityIds.map((key) => found(all.find((f) => f.facilityId === key)))
  }),
)
router.post(
  '/rank',
  route(async (req, b) => {
    const all = await list(req, b)
    if (production || b.mode === 'directory') {
      if (b.caseId || b.procedureId)
        all.sort((a, b) => Number(b.open) - Number(a.open) || a.low - b.low || a.km - b.km)
      return all.map((f) => ({ ...f, why: f.km + ' km · ' + f.specialties.join(', ') }))
    }
    const factors = ['cost', 'distance', 'rating', 'availability']
    const weights = factors.map((k) => amount(b.weights?.[k] ?? 50, 0, 100))
    const maxPrice = Math.max(1, ...all.map((f) => f.low)),
      maxDist = Math.max(1, ...all.map((f) => f.km))
    return all
      .map((f) => {
        const contribution = [
          f.low == null ? 0 : 1 - f.low / maxPrice,
          1 - f.km / maxDist,
          f.rating / 5,
          Number(f.open),
        ].map((v, i) => v * weights[i])
        const top = factors[contribution.indexOf(Math.max(...contribution))]
        return {
          ...f,
          score: contribution.reduce((a, x) => a + x, 0),
          why:
            (f.low == null ? 'Price unavailable' : '₹' + f.low) +
            ' · ' +
            f.km +
            ' km · ★ ' +
            f.rating +
            ' · ' +
            (f.open ? 'Slots available' : 'No open slots') +
            (Math.max(...contribution) ? ' · Strongest factor: ' + top : ''),
        }
      })
      .sort((a, b) => b.score - a.score)
  }),
)
export default router

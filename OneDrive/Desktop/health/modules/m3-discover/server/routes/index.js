import { Router } from 'express'
import { requireAuth, requireRole } from '../../../../base/server/auth.js'
import { ok, fail, asyncHandler } from '../../../../base/server/http.js'
import {
  validateInput,
  haversineKm,
} from '../services/overpass.js'
import {
  searchNearbyFacilities,
  getFacilityByOsmId,
  getSyntheticFacility,
  normalizeRankingInput,
  computeRanking,
  compareFacilities,
  upsertRanking,
} from '../services/facilities.js'

const router = Router()
router.use(requireAuth)

// Preserve Overpass error codes (502/504) that the base error handler
// would otherwise mask as 'INTERNAL' for 5xx responses.
function handleOverpassError(res, error) {
  if (error.status === 504 || error.status === 502) {
    res.status(error.status).json({
      ok: false,
      error: { code: error.code, message: error.message },
    })
    return true
  }
  return false
}

// GET /api/discover/facilities
// Query: lat (required), lng (required), radius (optional, default 5000m)
// Returns OSM-derived facilities only. No synthetic data is mixed in.
router.get(
  '/facilities',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    const { lat, lng, radius } = req.query
    const input = validateInput(lat, lng, radius)
    let facilities
    try {
      facilities = await searchNearbyFacilities({
        lat: input.lat,
        lng: input.lng,
        radius: input.radius,
      })
    } catch (error) {
      if (handleOverpassError(res, error)) return
      throw error
    }
    ok(res, {
      facilities,
      source: 'openstreetmap',
      attribution: '© OpenStreetMap contributors',
      count: facilities.length,
    })
  }),
)

// GET /api/discover/facilities/:id
// :id can be 'node/12345', 'way/12345', 'relation/12345' (OSM) or 'F1'..'F10' (synthetic-demo)
// Optional lat/lng query params for per-request distance calculation
router.get(
  '/facilities/:id',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    const { id } = req.params
    const { lat, lng } = req.query

    let facility
    let dataSource

    const osmMatch = id.match(/^(node|way|relation)\/(\d+)$/)
    if (osmMatch) {
      try {
        facility = await getFacilityByOsmId({
          osmType: osmMatch[1],
          osmId: osmMatch[2],
        })
      } catch (error) {
        if (handleOverpassError(res, error)) return
        throw error
      }
      dataSource = 'openstreetmap'
    } else if (/^F\d+$/.test(id)) {
      facility = await getSyntheticFacility(id)
      dataSource = 'synthetic-demo'
    }

    if (!facility) {
      throw fail(404, 'NOT_FOUND', 'Facility not found')
    }

    // Per-request distance calculation (never cached)
    if (lat !== undefined && lng !== undefined) {
      const userLat = Number(lat)
      const userLng = Number(lng)
      if (
        !Number.isFinite(userLat) ||
        userLat < -90 ||
        userLat > 90 ||
        !Number.isFinite(userLng) ||
        userLng < -180 ||
        userLng > 180
      ) {
        throw fail(400, 'INVALID_INPUT', 'lat and lng must be valid coordinates')
      }
      if (facility.lat !== undefined && facility.lng !== undefined) {
        facility.distanceKm = Number(
          haversineKm(userLat, userLng, facility.lat, facility.lng).toFixed(2),
        )
      }
    }

    ok(res, { ...facility, dataSource })
  }),
)

// POST /api/discover/compare
// Body: { facilityIds: string[], caseId?: string, procedureId?: string }
// Validates 2-4 unique facility IDs. Compares equivalent procedures only.
// Missing information is shown as "Not available".
router.post(
  '/compare',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    const { facilityIds, caseId, procedureId } = req.body

    if (!Array.isArray(facilityIds)) {
      throw fail(400, 'INVALID_INPUT', 'facilityIds must be an array')
    }
    if (facilityIds.length < 2 || facilityIds.length > 4) {
      throw fail(400, 'INVALID_INPUT', 'facilityIds must contain 2 to 4 facility IDs')
    }

    const uniqueIds = [...new Set(facilityIds)]
    if (uniqueIds.length !== facilityIds.length) {
      throw fail(400, 'INVALID_INPUT', 'facilityIds must be unique')
    }

    for (const fid of facilityIds) {
      if (typeof fid !== 'string' || fid.trim().length === 0) {
        throw fail(400, 'INVALID_INPUT', 'Each facility ID must be a non-empty string')
      }
    }

    if (
      procedureId !== undefined &&
      (typeof procedureId !== 'string' || procedureId.trim().length === 0)
    ) {
      throw fail(400, 'INVALID_INPUT', 'procedureId must be a non-empty string')
    }

    if (caseId !== undefined && (typeof caseId !== 'string' || caseId.trim().length === 0)) {
      throw fail(400, 'INVALID_INPUT', 'caseId must be a non-empty string')
    }

    const facilityDetails = []
    for (const fid of facilityIds) {
      let detail
      const osmMatch = fid.match(/^(node|way|relation)\/(\d+)$/)
      if (osmMatch) {
        try {
          detail = await getFacilityByOsmId({
            osmType: osmMatch[1],
            osmId: osmMatch[2],
          })
        } catch (error) {
          if (handleOverpassError(res, error)) return
          throw error
        }
        if (detail) {
          detail.dataSource = 'openstreetmap'
        }
      } else if (/^F\d+$/.test(fid)) {
        detail = await getSyntheticFacility(fid)
        if (detail) {
          detail.dataSource = 'synthetic-demo'
        }
      }

      if (!detail) {
        throw fail(404, 'NOT_FOUND', `Facility ${fid} not found`)
      }

      facilityDetails.push(detail)
    }

    const comparison = await compareFacilities(facilityDetails, procedureId)
    if (caseId) {
      comparison.caseId = caseId
    }
    ok(res, comparison)
  }),
)

// POST /api/discover/rank
// Body: { caseId, weights: { cost, distance, rating, availability }, lat?, lng?, radius? }
// Weights must each be 0-100 and sum to exactly 100.
// OSM facilities only; ranking is distance-based when location is provided.
// Without location, distance-based ranking is unavailable and rankings are empty.
// Upserts DiscoverRankings by caseId.
router.post(
  '/rank',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    const { caseId, weights, lat, lng, radius } = req.body

    if (!caseId || typeof caseId !== 'string' || caseId.trim().length === 0) {
      throw fail(400, 'INVALID_INPUT', 'caseId is required')
    }

    if (!weights || typeof weights !== 'object') {
      throw fail(400, 'INVALID_INPUT', 'weights are required')
    }

    const normalizedWeights = normalizeRankingInput(weights)

    let input = null
    const hasLocation =
      lat !== undefined || lng !== undefined || radius !== undefined
    if (hasLocation) {
      if (lat === undefined || lng === undefined) {
        throw fail(400, 'INVALID_INPUT', 'lat and lng must be provided together')
      }
      input = validateInput(lat, lng, radius)
    }

    let facilities = []
    if (input) {
      try {
        facilities = await searchNearbyFacilities({
          lat: input.lat,
          lng: input.lng,
          radius: input.radius,
        })
      } catch (error) {
        if (handleOverpassError(res, error)) return
        throw error
      }
    }

    const rankings = computeRanking(facilities, normalizedWeights, !!input)

    const facilityIds = rankings.map((r) => r.facilityId)
    const scores = rankings.map((r) => r.score)
    const explanations = rankings.map((r) => r.explanation)

    if (facilityIds.length > 0) {
      await upsertRanking(
        caseId,
        facilityIds,
        scores,
        explanations,
        normalizedWeights,
      )
    }

    ok(res, {
      caseId,
      rankings,
      weights: normalizedWeights,
      source: input ? 'openstreetmap' : 'no-location',
      ...(input && { attribution: '© OpenStreetMap contributors' }),
      distanceRankingUnavailable: !input,
    })
  }),
)

export default router

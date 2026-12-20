import { searchHospitals, searchById, haversineKm } from './overpass.js'
import { fail } from '../../../../base/server/http.js'
import DiscoverRankings from '../models/DiscoverRankings.js'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const SYNTHETIC_FACILITIES_PATH = join(__dirname, '../../mocks/facilities.json')

let syntheticCache = null

function normalizeFacility(raw, userLat, userLng) {
  const distanceKm = haversineKm(userLat, userLng, raw.lat, raw.lng)

  const addressParts = []
  if (raw.tags['addr:housenumber']) {
    addressParts.push(raw.tags['addr:housenumber'])
  }
  if (raw.tags['addr:street']) {
    addressParts.push(raw.tags['addr:street'])
  }
  if (raw.tags['addr:city']) {
    addressParts.push(raw.tags['addr:city'])
  }
  if (raw.tags['addr:postcode']) {
    addressParts.push(raw.tags['addr:postcode'])
  }

  // Emergency: yes -> true, no -> false, missing/unknown -> null
  let emergency = null
  if (raw.tags.emergency === 'yes') {
    emergency = true
  } else if (raw.tags.emergency === 'no') {
    emergency = false
  }

  // Facility type from OSM amenity or healthcare tag
  let facilityType = null
  if (raw.tags.amenity) {
    facilityType = raw.tags.amenity
  } else if (raw.tags.healthcare) {
    facilityType = raw.tags.healthcare
  }

  // Specialties from healthcare:speciality tag (OSM stores as string)
  let specialties = []
  if (raw.tags['healthcare:speciality']) {
    specialties = raw.tags['healthcare:speciality']
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean)
  }

  // Area from addr:city or addr:suburb
  let area = null
  if (raw.tags['addr:city']) {
    area = raw.tags['addr:city']
  } else if (raw.tags['addr:suburb']) {
    area = raw.tags['addr:suburb']
  }

  return {
    facilityId: `${raw.osmType}/${raw.osmId}`,
    osmId: raw.osmId,
    osmType: raw.osmType,
    source: 'openstreetmap',
    name: raw.tags.name || 'Untitled facility',
    lat: raw.lat,
    lng: raw.lng,
    distanceKm: Number(distanceKm.toFixed(2)),
    km: Number(distanceKm.toFixed(2)),
    area: area,
    address: addressParts.join(', ') || null,
    phone: raw.tags.phone || null,
    website: raw.tags.website || null,
    emergency: emergency,
    facilityType: facilityType,
    operator: raw.tags.operator || null,
    specialties: specialties,
    services: [],
    rating: null,
    category: null,
    ayushmanEmpanelled: null,
    verified: false,
    low: null,
    high: null,
    open: null,
    why: null,
    tags: raw.tags || {},
    dataSource: 'openstreetmap',
  }
}

async function searchNearbyFacilities({ lat, lng, radius }) {
  const { elements } = await searchHospitals({ lat, lng, radius })
  return elements
    .map((el) => normalizeFacility(el, lat, lng))
    .sort((a, b) => a.distanceKm - b.distanceKm)
}

async function getFacilityByOsmId({ osmId, osmType }) {
  const elements = await searchById(osmType, osmId)
  if (!elements || elements.length === 0) {
    return null
  }
  const raw = elements[0]
  return {
    facilityId: `${raw.osmType}/${raw.osmId}`,
    osmId: raw.osmId,
    osmType: raw.osmType,
    source: 'openstreetmap',
    name: raw.tags.name || 'Untitled facility',
    lat: raw.lat,
    lng: raw.lng,
    distanceKm: null,
    km: null,
    area: null,
    address: null,
    phone: raw.tags.phone || null,
    website: raw.tags.website || null,
    emergency: raw.tags.emergency === 'yes' ? true : raw.tags.emergency === 'no' ? false : null,
    facilityType: raw.tags.amenity || raw.tags.healthcare || null,
    operator: raw.tags.operator || null,
    specialties: raw.tags['healthcare:speciality']
      ? raw.tags['healthcare:speciality'].split(/[,;]/).map((s) => s.trim()).filter(Boolean)
      : [],
    services: [],
    rating: null,
    category: null,
    ayushmanEmpanelled: null,
    verified: false,
    low: null,
    high: null,
    open: null,
    why: null,
    tags: raw.tags || {},
    dataSource: 'openstreetmap',
  }
}

async function loadSyntheticFacilities() {
  if (syntheticCache) {
    return syntheticCache
  }
  const data = await readFile(SYNTHETIC_FACILITIES_PATH, 'utf8')
  const facilities = JSON.parse(data)
  syntheticCache = facilities.map((f) => ({
    ...f,
    dataSource: 'synthetic-demo',
  }))
  return syntheticCache
}

async function getSyntheticFacility(facilityId) {
  const facilities = await loadSyntheticFacilities()
  return facilities.find((f) => f.facilityId === facilityId) || null
}

function normalizeRankingInput(weights) {
  const { cost, distance, rating, availability } = weights

  const vals = {
    cost: Number(cost),
    distance: Number(distance),
    rating: Number(rating),
    availability: Number(availability),
  }

  for (const [key, value] of Object.entries(vals)) {
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      throw fail(400, 'INVALID_INPUT', `weight '${key}' must be a number between 0 and 100`)
    }
  }

  const sum = vals.cost + vals.distance + vals.rating + vals.availability
  if (sum !== 100) {
    throw fail(400, 'INVALID_INPUT', 'weights must sum to exactly 100')
  }

  return vals
}

function computeRanking(facilities, weights, hasLocation = true) {
  const { cost, distance, rating, availability } = weights

  return facilities
    .map((f) => {
      // Distance score: closer = higher score (0-100), capped at 50km
      let distanceScore = null
      let distanceFactorUsed = false
      if (hasLocation && f.distanceKm !== null && f.distanceKm !== undefined) {
        distanceScore = Math.max(0, 100 - (f.distanceKm / 50) * 100)
        distanceFactorUsed = true
      }

      // Rating score: 0-5 scale to 0-100
      let ratingScore = null
      let ratingFactorUsed = false
      if (f.rating !== null && f.rating !== undefined) {
        ratingScore = (f.rating / 5) * 100
        ratingFactorUsed = true
      }

      // Cost score: lower cost = higher score, capped at ₹100,000
      let costScore = null
      let costFactorUsed = false
      if (f.low !== null && f.low !== undefined && f.high !== null && f.high !== undefined) {
        const avgCost = (f.low + f.high) / 2
        costScore = Math.max(0, 100 - (avgCost / 100000) * 100)
        costFactorUsed = true
      }

      // Availability score
      let availabilityScore = null
      let availabilityFactorUsed = false
      if (f.open !== null && f.open !== undefined) {
        availabilityScore = f.open ? 100 : 0
        availabilityFactorUsed = true
      }

      // Weighted score using only factors with valid data
      let totalWeight = 0
      let weightedSum = 0
      const explanationParts = []

      if (costFactorUsed && cost > 0) {
        weightedSum += costScore * (cost / 100)
        totalWeight += cost / 100
        explanationParts.push(`Cost: ${costScore.toFixed(0)}/100`)
      }
      if (distanceFactorUsed && distance > 0) {
        weightedSum += distanceScore * (distance / 100)
        totalWeight += distance / 100
        explanationParts.push(`Distance: ${distanceScore.toFixed(0)}/100`)
      }
      if (ratingFactorUsed && rating > 0) {
        weightedSum += ratingScore * (rating / 100)
        totalWeight += rating / 100
        explanationParts.push(`Rating: ${ratingScore.toFixed(0)}/100`)
      }
      if (availabilityFactorUsed && availability > 0) {
        weightedSum += availabilityScore * (availability / 100)
        totalWeight += availability / 100
        explanationParts.push(`Availability: ${availabilityScore.toFixed(0)}/100`)
      }

      const score = totalWeight > 0 ? Number((weightedSum / totalWeight).toFixed(1)) : null

      let explanation
      if (score === null) {
        explanation = 'Insufficient data for ranking'
      } else if (
        distanceFactorUsed &&
        !ratingFactorUsed &&
        !costFactorUsed &&
        !availabilityFactorUsed
      ) {
        explanation = 'Distance-based ranking only (no rating, cost, or availability data available)'
      } else if (!hasLocation) {
        explanation = explanationParts.length > 0
          ? explanationParts.join(', ') + '. Distance-based ranking unavailable without location.'
          : 'Distance-based ranking unavailable without location.'
      } else {
        explanation = explanationParts.join(', ')
      }

      return {
        facilityId: f.facilityId || `${f.osmType}/${f.osmId}`,
        name: f.name,
        score,
        explanation,
        distanceKm: f.distanceKm,
        dataSource: f.dataSource,
      }
    })
    .sort((a, b) => {
      if (a.score === null && b.score === null) return 0
      if (a.score === null) return 1
      if (b.score === null) return -1
      return b.score - a.score
    })
}

async function compareFacilities(facilityDetails, procedureId) {
  return {
    procedureId: procedureId || null,
    note:
      'OSM facilities provide location data only. Synthetic-demo facilities provide illustrative pricing and packages. Never compare OSM-derived location data with synthetic pricing as equivalent.',
    sourceSeparation:
      'OSM and synthetic-demo data are displayed side-by-side but never merged or inferred from each other. Each facility retains its own dataSource.',
    facilities: facilityDetails.map((f) => ({
      facilityId: f.facilityId || `${f.osmType}/${f.osmId}`,
      name: f.name,
      dataSource: f.dataSource,
      distanceKm: f.distanceKm !== null && f.distanceKm !== undefined ? f.distanceKm : 'Not available',
      km: f.distanceKm !== null && f.distanceKm !== undefined ? f.distanceKm : 'Not available',
      area: f.area !== null && f.area !== undefined ? f.area : 'Not available',
      category: f.category !== null && f.category !== undefined ? f.category : 'Not available',
      specialties:
        f.specialties && f.specialties.length > 0 ? f.specialties : ['Not available'],
      services: f.services && f.services.length > 0 ? f.services : ['Not available'],
      estimatedCost:
        f.low !== null && f.low !== undefined && f.high !== null && f.high !== undefined
          ? { low: f.low, high: f.high, currency: 'INR', label: 'Indicative estimate (demo only)' }
          : 'Not available',
      open:
        f.open !== null && f.open !== undefined ? f.open : 'Not available',
      rating: f.rating !== null && f.rating !== undefined ? f.rating : 'Not available',
      phone: f.phone || 'Not available',
      address: f.address || 'Not available',
      website: f.website || 'Not available',
      emergency:
        f.emergency !== null && f.emergency !== undefined ? f.emergency : 'Not available',
    })),
  }
}

async function upsertRanking(caseId, facilityIds, scores, explanations, preferences) {
  const existing = await DiscoverRankings.findOne({ caseId })
  if (existing) {
    existing.facilityIds = facilityIds
    existing.rankingScores = scores
    existing.rankingExplanations = explanations
    existing.preferencesUsed = preferences
    existing.updatedAt = new Date()
    return existing.save()
  }

  return DiscoverRankings.create({
    caseId,
    facilityIds,
    rankingScores: scores,
    rankingExplanations: explanations,
    preferencesUsed: preferences,
  })
}

export {
  normalizeFacility,
  searchNearbyFacilities,
  getFacilityByOsmId,
  loadSyntheticFacilities,
  getSyntheticFacility,
  normalizeRankingInput,
  computeRanking,
  compareFacilities,
  upsertRanking,
}

import { fail } from '../../../../base/server/http.js'

const DEFAULT_ENDPOINTS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter',
]
const ENDPOINTS_ENV = 'OVERPASS_ENDPOINT'
const DEFAULT_TTL_MS = 5 * 60 * 1000
const DEFAULT_RADIUS_M = 5000
const MAX_RADIUS_M = 50000
const EARTH_RADIUS_KM = 6371
const MAX_RETRIES_PER_ENDPOINT = 1

function getEndpoints() {
  const env = process.env[ENDPOINTS_ENV]
  if (!env || env.trim().length === 0) {
    return [...DEFAULT_ENDPOINTS]
  }
  return env.split(',').map((e) => e.trim()).filter(Boolean)
}

const OSM_TAG_QUERIES = [
  'amenity=hospital',
  'amenity=clinic',
  'amenity=doctors',
  'healthcare=hospital',
  'healthcare=clinic',
  'healthcare=doctor',
]

const OSM_ELEMENT_TYPES = ['node', 'way', 'relation']

function validateInput(lat, lng, radius) {
  const latitude = Number(lat)
  const longitude = Number(lng)
  const rad = radius === undefined ? DEFAULT_RADIUS_M : Number(radius)

  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw fail(400, 'INVALID_INPUT', 'latitude must be a number between -90 and 90')
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw fail(400, 'INVALID_INPUT', 'longitude must be a number between -180 and 180')
  }
  if (!Number.isFinite(rad) || rad <= 0 || rad > MAX_RADIUS_M) {
    throw fail(400, 'INVALID_INPUT', `radius must be a number between 0 and ${MAX_RADIUS_M}`)
  }

  return { lat: latitude, lng: longitude, radius: rad }
}

function buildQuery({ lat, lng, radius }) {
  const clauses = []
  for (const type of OSM_ELEMENT_TYPES) {
    for (const tag of OSM_TAG_QUERIES) {
      const [key, value] = tag.split('=')
      clauses.push(`${type}["${key}"="${value}"](around:${radius},${lat},${lng});`)
    }
  }
  return `[out:json][timeout:25];\n(${clauses.join('\n')});\nout center tags;`
}

function queryById(osmType, osmId) {
  return `[out:json][timeout:25];\n${osmType}(${osmId});\nout center tags;`
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return EARTH_RADIUS_KM * c
}

function parseElements(elements) {
  return elements
    .map((el) => {
      let lat
      let lng
      if (el.type === 'node') {
        lat = el.lat
        lng = el.lon
      } else if (el.center) {
        lat = el.center.lat
        lng = el.center.lon
      }
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return null
      }
      return {
        osmId: el.id,
        osmType: el.type,
        lat,
        lng,
        tags: el.tags || {},
      }
    })
    .filter(Boolean)
}

function dedupe(elements) {
  const seen = new Set()
  return elements.filter((el) => {
    const key = `${el.osmType}/${el.osmId}`
    if (seen.has(key)) {
      return false
    }
    seen.add(key)
    return true
  })
}

const cache = new Map()
const inflight = new Map()

function cacheKey(lat, lng, radius) {
  return `${lat.toFixed(3)}|${lng.toFixed(3)}|${radius}`
}

async function fetchOverpass(query, { timeoutMs = 30000 } = {}) {
  const endpoints = getEndpoints()
  const lastErrors = []

  for (let i = 0; i < endpoints.length; i++) {
    const endpoint = endpoints[i]
    for (let attempt = 0; attempt <= MAX_RETRIES_PER_ENDPOINT; attempt++) {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'CareNavigator/1.0 (https://github.com/om-tiwari02/health)',
          },
          body: `data=${encodeURIComponent(query)}`,
          signal: controller.signal,
        })

        if (response.status === 429) {
          const retryAfter = response.headers.get('retry-after')
          lastErrors.push({
            endpoint,
            status: 429,
            code: 'OVERPASS_RATE_LIMITED',
            message: `Rate limited${retryAfter ? `, retry-after ${retryAfter}s` : ''}`,
          })
          clearTimeout(timeoutId)
          break // Move to next endpoint on rate limit
        }

        if (!response.ok) {
          lastErrors.push({
            endpoint,
            status: response.status,
            code: 'OVERPASS_ERROR',
            message: `Overpass API returned ${response.status}`,
          })
          break // Move to next endpoint on HTTP error
        }

        const payload = await response.json()
        if (!payload || !Array.isArray(payload.elements)) {
          lastErrors.push({
            endpoint,
            status: 502,
            code: 'OVERPASS_ERROR',
            message: 'Overpass API returned invalid response',
          })
          break // Move to next endpoint on invalid response
        }

        return payload.elements
      } catch (error) {
        clearTimeout(timeoutId)
        if (error.name === 'AbortError') {
          lastErrors.push({
            endpoint,
            status: 504,
            code: 'OVERPASS_TIMEOUT',
            message: 'Overpass API request timed out',
          })
          break // Move to next endpoint on timeout
        }
        if (error.status && error.code) {
          lastErrors.push({ endpoint, status: error.status, code: error.code, message: error.message })
          break // Move to next endpoint on known error
        }
        lastErrors.push({
          endpoint,
          status: 502,
          code: 'OVERPASS_ERROR',
          message: error.message || 'Overpass API request failed',
        })
        break // Move to next endpoint on network error
      } finally {
        clearTimeout(timeoutId)
      }
    }
  }

  const last = lastErrors[lastErrors.length - 1]
  throw fail(last?.status || 502, last?.code || 'OVERPASS_ERROR', last?.message || 'All Overpass endpoints failed')
}

async function searchById(osmType, osmId) {
  const elements = await fetchOverpass(queryById(osmType, osmId))
  return dedupe(parseElements(elements))
}

async function searchHospitals({ lat, lng, radius }) {
  const input = validateInput(lat, lng, radius)
  const key = cacheKey(input.lat, input.lng, input.radius)
  const now = Date.now()

  const cached = cache.get(key)
  if (cached && cached.expiry > now) {
    return {
      ...cached.data,
      fromCache: true,
      center: { lat: input.lat, lng: input.lng },
      radius: input.radius,
    }
  }

  const inFlight = inflight.get(key)
  if (inFlight) {
    const elements = await inFlight
    return buildResult(elements, input, false)
  }

  const promise = (async () => {
    const query = buildQuery(input)
    const elements = await fetchOverpass(query)
    return dedupe(parseElements(elements))
  })()

  inflight.set(key, promise)
  try {
    const elements = await promise
    cache.set(key, {
      data: { elements },
      expiry: now + DEFAULT_TTL_MS,
    })
    return buildResult(elements, input, false)
  } finally {
    inflight.delete(key)
  }
}

function buildResult(elements, input) {
  return {
    elements,
    source: 'openstreetmap',
    attribution: '© OpenStreetMap contributors',
    count: elements.length,
    fromCache: false,
    center: { lat: input.lat, lng: input.lng },
    radius: input.radius,
  }
}

export {
  DEFAULT_ENDPOINTS,
  ENDPOINTS_ENV,
  getEndpoints,
  DEFAULT_TTL_MS,
  MAX_RADIUS_M,
  validateInput,
  buildQuery,
  queryById,
  haversineKm,
  parseElements,
  dedupe,
  searchHospitals,
  searchById,
  fetchOverpass,
  cacheKey,
}

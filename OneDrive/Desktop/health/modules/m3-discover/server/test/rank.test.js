import { createApp } from '../../../../base/server/app.js'
import { connectDB, closeDB } from '../../../../base/server/db.js'
import { User } from '../../../../base/server/models.js'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { secret } from '../../../../base/server/config.js'

let app
let server
let token

async function setup() {
  await connectDB()
  app = await createApp()
  server = app.listen(0)

  const email = `testpatient_${Date.now()}@example.com`
  const passwordHash = await bcrypt.hash('TestPass123!', 12)
  const user = await User.create({
    email,
    name: 'Test Patient',
    passwordHash,
    role: 'patient',
  })

  token = jwt.sign({ sub: user.id }, secret, { expiresIn: '8h' })
}

async function teardown() {
  await closeDB()
  if (server) server.close()
}

async function request(method, path, body, auth = true) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (auth && token) {
    opts.headers.Authorization = `Bearer ${token}`
  }
  if (body) {
    opts.body = JSON.stringify(body)
  }
  const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, opts)
  const data = await res.json()
  return { status: res.status, body: data }
}

let passed = 0
let failed = 0
let overpassReachable = false
function t(cond, msg) {
  if (cond) {
    passed++
  } else {
    failed++
    console.log(`FAIL: ${msg}`)
  }
}

async function runTests() {
  await setup()
  try {
    // Check Overpass reachability once
    try {
      const r = await request('GET', '/api/discover/facilities?lat=23.23&lng=77.41&radius=5000')
      overpassReachable = r.status === 200
    } catch {
      overpassReachable = false
    }
    console.log(`Overpass API: ${overpassReachable ? 'REACHABLE' : 'UNREACHABLE'}`)

    // ============ Test 1: Valid coordinates ============
    console.log('\n--- Test: Valid coordinates ---')
    if (overpassReachable) {
      let r = await request('POST', '/api/discover/rank', {
        caseId: 'C-VALID-COORDS',
        weights: { cost: 40, distance: 40, rating: 20, availability: 0 },
        lat: 23.23,
        lng: 77.41,
      })
      t(r.status === 200, 'valid coordinates returns 200')
      if (r.status === 200) {
        t(r.body.ok === true, 'response has ok=true')
        t(r.body.data.caseId === 'C-VALID-COORDS', 'caseId preserved')
        t(Array.isArray(r.body.data.rankings), 'rankings is array')
        t(r.body.data.distanceRankingUnavailable === false, 'distanceRankingUnavailable is false')
        t(r.body.data.source === 'openstreetmap', 'source is openstreetmap')
        t(r.body.data.attribution === '© OpenStreetMap contributors', 'attribution present')
      }
    } else {
      console.log('  [SKIP] Overpass unreachable')
    }

    // ============ Test 2: Missing coordinates ============
    console.log('\n--- Test: Missing coordinates ---')
    let r = await request('POST', '/api/discover/rank', {
      caseId: 'C-MISSING-COORDS',
      weights: { cost: 50, distance: 30, rating: 20, availability: 0 },
    })
    t(r.status === 200, 'missing coordinates returns 200 (not 400)')
    if (r.status === 200) {
      t(r.body.ok === true, 'response has ok=true')
      t(r.body.data.caseId === 'C-MISSING-COORDS', 'caseId preserved')
      t(Array.isArray(r.body.data.rankings), 'rankings is array')
      t(r.body.data.rankings.length === 0, 'rankings is empty when no location')
      t(r.body.data.distanceRankingUnavailable === true, 'distanceRankingUnavailable is true')
      t(r.body.data.source === 'no-location', 'source is no-location')
      t(r.body.data.attribution === undefined, 'no attribution when no location')
    }

    // ============ Test 3: Invalid coordinates ============
    console.log('\n--- Test: Invalid coordinates ---')
    r = await request('POST', '/api/discover/rank', {
      caseId: 'C-INVALID-COORDS',
      weights: { cost: 50, distance: 30, rating: 20, availability: 0 },
      lat: 91,
      lng: 77.41,
    })
    t(r.status === 400, 'invalid lat returns 400')
    if (r.status === 400) {
      t(r.body.error.code === 'INVALID_INPUT', 'error code is INVALID_INPUT')
    }

    r = await request('POST', '/api/discover/rank', {
      caseId: 'C-INVALID-COORDS-2',
      weights: { cost: 50, distance: 30, rating: 20, availability: 0 },
      lat: 23.23,
      lng: 181,
    })
    t(r.status === 400, 'invalid lng returns 400')

    r = await request('POST', '/api/discover/rank', {
      caseId: 'C-INVALID-COORDS-3',
      weights: { cost: 50, distance: 30, rating: 20, availability: 0 },
      lat: 23.23,
      lng: 77.41,
      radius: -1,
    })
    t(r.status === 400, 'invalid radius returns 400')

    r = await request('POST', '/api/discover/rank', {
      caseId: 'C-INVALID-COORDS-4',
      weights: { cost: 50, distance: 30, rating: 20, availability: 0 },
      lat: 23.23,
    })
    t(r.status === 400, 'lat without lng returns 400')

    r = await request('POST', '/api/discover/rank', {
      caseId: 'C-INVALID-COORDS-5',
      weights: { cost: 50, distance: 30, rating: 20, availability: 0 },
      lng: 77.41,
    })
    t(r.status === 400, 'lng without lat returns 400')

    // ============ Test 4: Ranking without location ============
    console.log('\n--- Test: Ranking without location ---')
    r = await request('POST', '/api/discover/rank', {
      caseId: 'C-NO-LOCATION',
      weights: { cost: 100, distance: 0, rating: 0, availability: 0 },
    })
    t(r.status === 200, 'ranking without location returns 200')
    if (r.status === 200) {
      t(r.body.data.rankings.length === 0, 'no rankings without location')
      t(r.body.data.distanceRankingUnavailable === true, 'distance ranking unavailable flagged')
    }

    // ============ Test 5: Weights validation (existing behavior) ============
    console.log('\n--- Test: Weights validation ---')
    r = await request('POST', '/api/discover/rank', {
      caseId: 'C-WEIGHTS-1',
      weights: { cost: 50, distance: 30, rating: 10, availability: 5 },
    })
    t(r.status === 400, 'weights not summing to 100 returns 400')

    r = await request('POST', '/api/discover/rank', {
      caseId: 'C-WEIGHTS-2',
      weights: { cost: 110, distance: -10, rating: 0, availability: 0 },
    })
    t(r.status === 400, 'weight out of range returns 400')

    r = await request('POST', '/api/discover/rank', {
      weights: { cost: 25, distance: 25, rating: 25, availability: 25 },
    })
    t(r.status === 400, 'missing caseId returns 400')

    r = await request('POST', '/api/discover/rank', {
      caseId: 'C-WEIGHTS-3',
    })
    t(r.status === 400, 'missing weights returns 400')

    // ============ Test 6: Upsert with missing coordinates ============
    console.log('\n--- Test: Upsert without location ---')
    r = await request('POST', '/api/discover/rank', {
      caseId: 'C-UPSERT-NO-LOC',
      weights: { cost: 50, distance: 50, rating: 0, availability: 0 },
    })
    t(r.status === 200, 'first upsert without location returns 200')

    r = await request('POST', '/api/discover/rank', {
      caseId: 'C-UPSERT-NO-LOC',
      weights: { cost: 30, distance: 70, rating: 0, availability: 0 },
    })
    t(r.status === 200, 'second upsert without location returns 200')
    if (r.status === 200) {
      t(r.body.data.weights.cost === 30, 'upsert updated cost weight')
      t(r.body.data.weights.distance === 70, 'upsert updated distance weight')
    }

    console.log(`\nResults: ${passed} passed, ${failed} failed`)
  } finally {
    await teardown()
  }
  process.exit(failed > 0 ? 1 : 0)
}

runTests().catch((err) => {
  console.error('Test runner error:', err)
  process.exit(1)
})

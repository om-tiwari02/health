import { MongoMemoryServer } from 'mongodb-memory-server-core'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import accounts from '../../shared/demo.json' with { type: 'json' }
import { once } from 'node:events'
export async function sandbox() {
  const temp = await mkdtemp(join(tmpdir(), 'care-demo-'))
  const db = await MongoMemoryServer.create()
  Object.assign(process.env, {
    LOCALAPPDATA: temp,
    SMTP_PREVIEW: 'true',
    SMTP_HOST: '',
    NODE_ENV: 'test',
    MONGO_URI: db.getUri(),
  })
  await import('../seed.js')
  const { connectDB, closeDB } = await import('../db.js')
  await connectDB()
  const { createApp } = await import('../app.js')
  const app = await createApp()
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  const call = async (path, token, body, method = body ? 'POST' : 'GET', expected = 200) => {
    const res = await fetch(origin + '/api/' + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: 'Bearer ' + token }),
      },
      body: JSON.stringify(body),
    })
    const json = await res.json()
    if (expected)
      assert.equal(res.status, expected, path + ' ' + res.status + ' ' + json.error?.message)
    return expected ? json.data : res.status
  }
  return {
    origin,
    app,
    call,
    async code() {
      return (await readFile(join(temp, '.care-navigator/mail/latest.eml'), 'utf8')).match(
        /code is (\d{6})/,
      )[1]
    },
    async close() {
      server.close()
      await closeDB()
      await db.stop()
      await rm(temp, { recursive: true, force: true })
    },
  }
}
export async function journey({ call, code }) {
  const { token: p } = await call('auth/login', null, { ...accounts[0], portal: 'patient' })
  async function signup() {
    const email = 'second@example.test'
    const issued = await call('auth/register/code', null, { email })
    assert.deepEqual(issued, { preview: true })
    return { ...accounts[0], email, code: await code() }
  }
  const { token: a } = await call('auth/login', null, { ...accounts[1], portal: 'hospital_admin' })
  let { token: p2 } = await call('auth/register', null, await signup(), 'POST', 201)
  const { token: admin } = await call('auth/login', null, accounts[2])
  const [facility] = (await call('catalog', admin)).facilities
  await call('catalog/' + facility.facilityId, p, facility, 'PATCH', 403)
  assert.equal(
    (
      await call(
        'catalog/' + facility.facilityId,
        admin,
        { ...facility, area: 'Updated area' },
        'PATCH',
      )
    ).area,
    'Updated area',
  )
  for (const text of [
    'crushing chest pain',
    'सांस लेने में दिक्कत',
    'seene mein dard',
    'cannot breathe',
    'heavy bleeding',
  ]) {
    const answer = await call('intake/chat', p, { provider: 'groq', text })
    assert.equal(answer.urgency, 'emergency')
    assert.match(answer.reply, /112/)
  }
  assert.equal(
    (await call('intake/cases', p, { urgency: 'planned', reportSummary: 'seizure' })).urgency,
    'emergency',
  )
  assert.equal(
    (await call('intake/reports', p, { text: 'high fever', provider: 'groq' })).urgency,
    'emergency',
  )
  assert.equal((await call('intake/generic?drug=paracetamol', p))[0].jan, 4.15)
  assert.match((await call('intake/chat', p, { text: 'tooth pain' })).reply, /Dentistry/)
  await call('intake/cases', p, { problemText: 'test' }, 'POST', 400)
  await call('intake/me', p, undefined, 'DELETE', 403)
  const c = await call('intake/cases', p, {
    city: 'Bhopal',
    budget: 6500,
    consent: true,
    reportSummary: 'Private sample report',
    procedureId: 'P1',
    problemText: 'Sample eye appointment',
    card: 'yes',
  })
  const caseId = c.caseId
  const published = await call('cost/estimate', p, {
    caseId,
    procedureId: 'P1',
    city: 'Bhopal',
    rateCode: 'OP099',
  })
  assert.deepEqual([published.low, published.high], [10251, 12060])
  const scheme = await call('cost/estimate', p, {
    caseId,
    procedureId: 'P1',
    city: 'Bhopal',
    rateCode: 'SE020A',
  })
  assert.equal(scheme.high, 5300)
  assert.equal(scheme.additionalExpenses[0].high, 3000)
  const scenario = await call('cost/savings/' + scheme.estimateId, p)
  assert.equal(scenario.savings, null)
  assert.equal(scenario.medicines.length, 4)
  await call(
    'cost/estimate',
    p,
    { caseId, procedureId: 'P1', city: 'Bhopal', rateCode: 'RI089' },
    'POST',
    400,
  )
  for (const mode of ['demo', 'directory']) {
    const rows = await call('discover/rank', p, { mode, procedureId: 'P1' })
    assert.equal(rows.length, 5)
    assert.ok(rows.every((f) => f.specialties.includes('Ophthalmology')))
    if (mode === 'directory')
      assert.ok(
        rows.every((f) => f.source && f.rating === null && f.low === null && f.open === null),
      )
  }
  await call('discover/directions', p, { facilityId: 'BH01', lat: 23.23, lng: 77.41 }, 'POST', 400)
  const mongoose = (await import('mongoose')).default
  const db = mongoose.connection.db
  const stored = await db.collection('intake_cases').findOne({ caseId })
  assert.ok(stored.sealedText)
  assert.ok(!JSON.stringify(stored).includes(c.reportSummary))
  assert.equal((await call('intake/cases/' + caseId, p)).reportSummary, c.reportSummary)
  const rejected = await call('intake/cases', p, { ...c, procedureId: 'P4', consent: true })
  assert.equal(
    (await call('care/offers?caseId=' + rejected.caseId + '&confirmTiming=yes', p)).eligible,
    false,
  )
  const other = await call('intake/cases', p2, { ...c, age: 72, urgency: 'soon', consent: true })
  assert.match(other.eligibleSchemes[0].name, /70/)
  const guide = await call('intake/scheme-guide/' + other.caseId, p2)
  assert.equal(guide.screening.age, 72)
  assert.equal(guide.guides.length, 6)
  assert.equal(guide.screening.card, '')
  await call('intake/scheme-guide/' + other.caseId, p, undefined, 'GET', 404)
  await call('cost/guides', p, undefined, 'GET', 403)
  assert.equal(
    (await call('care/offers?caseId=' + other.caseId + '&confirmTiming=yes', p2)).flexible,
    false,
  )
  const flexible = await call('care/offers?caseId=' + caseId + '&confirmTiming=yes', p)
  assert.ok(flexible.flexible && flexible.offers[0].later && flexible.offers[0].difference > 0)
  const delayed = flexible.offers[0]
  await call(
    'care/bookings',
    p,
    { caseId, slotId: delayed.slotId, accepted: true, acceptedPrice: delayed.packagePrice },
    'POST',
    409,
  )
  assert.ok(!(await call('care/offers?caseId=' + caseId, p)).offers.some((s) => s.later))
  await db
    .collection('intake_cases')
    .updateOne({ caseId: other.caseId }, { $set: { urgency: 'emergency' } })
  await call('intake/scheme-guide/' + other.caseId, p2, undefined, 'GET', 409)
  await call('care/offers?caseId=' + other.caseId, p2, undefined, 'GET', 409)
  await call('discover/facilities?caseId=' + other.caseId, p2, undefined, 'GET', 409)
  await call('account', p2, { confirm: true, password: 'incorrect' }, 'DELETE', 400)
  await call('account', p2, { confirm: true, password: accounts[0].password }, 'DELETE')
  assert.equal(await db.collection('intake_cases').countDocuments({ userId: other.userId }), 0)
  await call('care/plans', p2, undefined, 'GET', 401)
  const replacement = await call('auth/register', null, await signup(), 'POST', 201)
  p2 = replacement.token
  assert.equal((await call('intake/eligibility/' + caseId, p)).length, 1)
  await call('intake/cases/' + caseId, p2, undefined, 'GET', 404)
  await call('care/rates', a, { 'Cataract surgery': 18000 }, 'PATCH')
  const e = await call('cost/estimate', p, {
    caseId,
    city: 'Bhopal',
    procedureId: 'P1',
    hospital: 'Charity',
    room: 'General',
  })
  assert.equal(e.high, 18000)
  assert.equal(
    e.lineItems.reduce((n, i) => n + i.low, 0),
    e.low,
  )
  assert.equal((await call('cost/procedures?caseId=' + caseId, p)).patientCase.caseId, caseId)
  const slot = await call('care/slots', a, {
    date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    procedureId: 'P1',
    packagePrice: 8000,
    floorPrice: 7000,
  })
  assert.equal((await call('cost/savings/' + e.estimateId, p)).savings, 11000)
  assert.ok(
    (await call('discover/facilities?caseId=' + caseId, p)).some(
      (f) => f.facilityId === 'F1' && f.low === 7000,
    ),
  )
  const list = await call('discover/rank', p, {
    caseId,
    weights: { cost: 100, distance: 0, rating: 0, availability: 0 },
  })
  assert.equal(list[0].facilityId, 'F1')
  const offer = (await call('care/offers?caseId=' + caseId, p)).offers[0]
  assert.equal(offer.gap, 500)
  assert.equal(offer.floorPrice, undefined)
  assert.equal(offer.packagePrice, 7000)
  assert.equal((await call('care/bookings', a)).length, 0)
  await call(
    'care/bookings',
    p,
    { caseId, slotId: slot.slotId, accepted: true, acceptedPrice: 1 },
    'POST',
    409,
  )
  await call('care/slots/' + slot.slotId, a, { status: 'closed' }, 'PATCH')
  assert.ok(
    !(await call('care/offers?caseId=' + caseId, p)).offers.some((x) => x.slotId === slot.slotId),
  )
  await call('care/slots/' + slot.slotId, a, { status: 'open' }, 'PATCH')
  const results = await Promise.all(
    [1, 2].map(() =>
      call(
        'care/bookings',
        p,
        { caseId, slotId: slot.slotId, accepted: true, acceptedPrice: 7000 },
        'POST',
        null,
      ),
    ),
  )
  assert.deepEqual(results.sort(), [200, 409])
  const [booking] = await call('care/my-bookings', p)
  const bookingId = booking.bookingId
  assert.equal(booking.lockedPrice, 7000)
  assert.deepEqual(Object.keys((await call('care/bookings', a))[0]).sort(), [
    'bookingId',
    'lockedPrice',
    'slotId',
    'status',
  ])
  assert.equal((await call('care/booking-details/' + bookingId, p)).slot.postedPrice, 8000)
  await call('care/bookings/' + bookingId, p2, undefined, 'GET', 404)
  await call('care/bookings/' + bookingId + '/bill', p, { billAmount: 9000 }, 'PATCH', 403)
  await call('care/bookings/' + bookingId + '/bill', a, { billAmount: 9000 }, 'PATCH')
  assert.equal((await call('cost/procedures?bookingId=' + bookingId, p)).hospitalBill, 9000)
  const [plan] = await call('care/plans', p)
  const planId = plan.planId
  assert.equal(
    (
      await call(
        'care/plans/' + planId + '/steps/1',
        p,
        { spent: 500, status: 'Completed' },
        'PATCH',
      )
    ).actual,
    500,
  )
  const audit = await call('cost/audit', p, { billAmount: 9000, bookingId })
  assert.equal(audit.excess, 2000)
  assert.equal(
    (await call('cost/audit', p, { billAmount: 9000, estimateId: e.estimateId })).excess,
    0,
  )
  await call(
    'care/profile',
    p,
    { consentGiven: true, age: 44, city: 'Bhopal', allergies: 'test' },
    'PATCH',
  )
  assert.equal((await call('care/profile', p)).age, 44)
  await call('care/profile', p, undefined, 'DELETE')
  assert.equal((await call('care/profile', p)).consentGiven, false)
  await call('care/reminders', p, { title: 'Follow up', date: '2099-01-01' })
  assert.equal((await call('care/reminders', p)).length, 1)
  assert.equal((await call('care/reminders', p2)).length, 0)
  return { caseId, estimateId: e.estimateId, auditId: audit.auditId, bookingId, planId, id: 'F1' }
}

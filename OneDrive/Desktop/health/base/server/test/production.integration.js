import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import nodemailer from 'nodemailer'
import { chromium } from 'playwright'
import { spawnSync } from 'node:child_process'

const failed = spawnSync(process.execPath, ['base/server/production.js'], {
  env: { SystemRoot: process.env.SystemRoot || '' },
  encoding: 'utf8',
})
assert.match(failed.stderr, /Invalid production settings/)
const repl = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
const origin = 'https://care.example.org'
const random = () => randomBytes(32).toString('hex')
const mailbox = new Map()
nodemailer.createTransport = () => ({
  sendMail: async ({ to, text }) => mailbox.set(to, text.match(/code is (\d{6})/)[1]),
})
Object.assign(process.env, {
  NODE_ENV: 'production',
  APP_ORIGIN: origin,
  MONGO_URI: repl.getUri('isolated_test'),
  JWT_SECRET: random(),
  REPORT_KEY: random(),
  SMTP_HOST: 'smtp.example.org',
  SMTP_USER: 'test@example.org',
  SMTP_PASS: random(),
  SMTP_FROM: 'test@example.org',
  SMTP_PORT: '587',
  SMTP_PREVIEW: 'false',
  SMTP_GMAIL_LOCAL: 'false',
  VITE_USE_MOCKS: 'false',
  GROQ_API_KEY: '',
  TRUSTED_PROXY: '',
  OSRM_ORIGIN: '',
})
let server, browser, close
try {
  const { connectDB, closeDB } = await import('../db.js')
  close = closeDB
  await connectDB()
  const { createApp } = await import('../app.js')
  const { today } = await import('../records.js')
  const { provisionPartner } = await import('../live.js')
  server = (await createApp()).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = 'http://127.0.0.1:' + server.address().port
  const call = async (
    path,
    cookie = '',
    body,
    method = body ? 'POST' : 'GET',
    status = 200,
    from = origin,
  ) => {
    const res = await fetch(base + '/api/' + path, {
      method,
      headers: { cookie, origin: from, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    assert.equal(res.status, status, path + ' ' + res.status + ' ' + data.error?.message)
    const header = res.headers.get('set-cookie')
    if (header && path !== 'auth/logout') {
      assert.match(header, /__Host-care=.*HttpOnly; Secure; SameSite=Strict/)
      assert.ok(!data.data.token)
      return header.split(';')[0]
    }
    return data.data
  }
  assert.equal((await fetch(base + '/readyz')).status, 200)
  const spa = await fetch(base + '/discover')
  assert.match(spa.headers.get('content-security-policy'), /frame-ancestors 'none'/)
  assert.match(await spa.text(), /id="root"/)
  await call('missing', '', undefined, 'GET', 404)
  await call('auth/login', '', {}, 'POST', 403, 'https://unrelated.example.org')
  const password = random()
  const unpartnered = await call('auth/register/code', '', { email: 'unused@example.org' })
  assert.equal(unpartnered.preview, false)
  const staffEmail = 'staff@example.org'
  await provisionPartner({ email: staffEmail, facilityId: 'BH01', approval: 'TEST-123' })
  await call('auth/password/reset/code', '', { email: staffEmail })
  await call('auth/password/reset', '', {
    email: staffEmail,
    password,
    code: mailbox.get(staffEmail),
  })
  const staff = await call('auth/login', '', {
    email: staffEmail,
    password,
    portal: 'hospital_admin',
  })
  const patient = async (email) => {
    await call('auth/register/code', '', { email })
    const payload = {
      email,
      name: 'Example',
      password,
      role: 'hospital_admin',
      code: mailbox.get(email),
    }
    await call('auth/password/reset', '', { email, password, code: payload.code }, 'POST', 401)
    const cookie = await call('auth/register', '', payload, 'POST', 201)
    assert.equal((await call('auth/me', cookie)).role, 'patient')
    return cookie
  }
  const patients = await Promise.all([1, 2, 3].map((i) => patient('user' + i + '@example.org')))
  const p = patients[0]
  assert.equal((await call('care/offers', p)).offers.length, 0)
  assert.equal((await call('catalog', p)).facilities.length, 1)
  await call('care/rates', staff, { 'Cataract surgery': 20000 }, 'PATCH')
  const [rate] = (await call('cost/procedures', p)).partnerRates
  assert.equal(rate.price, 20000)
  assert.equal((await call('discover/facilities/BH01?procedureId=P1', p)).rateCard.price, 20000)
  const input = { procedureId: 'P1', city: 'Bhopal', partnerId: 'BH01', posted: rate.posted }
  assert.equal((await call('cost/estimate', p, { ...input, price: 1 })).high, 20000)
  await call('care/rates', staff, { 'Cataract surgery': 19500 }, 'PATCH')
  await call('cost/estimate', p, input, 'POST', 400)
  const proc = { procedureId: 'P1', city: 'Bhopal' }
  await call('cost/estimate', p, { ...proc, hospital: 'Private', room: 'General' }, 'POST', 400)
  assert.equal((await call('cost/estimate', p, { ...proc, rateCode: 'RK26-P1' })).high, 60000)
  assert.equal(
    (await call('cost/estimate', p, { ...proc, procedureId: 'P8', rateCode: 'SB036A' })).high,
    14100,
  )
  const directory = async () => await call('discover/facilities?mode=demo', p)
  assert.equal((await directory()).length, 7)
  await call('care/ratings', p, undefined, 'GET', 403)
  for (const [i, cookie] of patients.entries()) {
    const { caseId } = await call('intake/cases', cookie, {
      ...proc,
      consent: true,
      budget: 20123,
      problemText: 'Cataract case',
    })
    const { slotId } = await call('care/slots', staff, {
      procedureId: 'P1',
      packagePrice: 17000,
      floorPrice: 16000,
      date: today(),
    })
    const list = await call('discover/rank', cookie, { caseId })
    assert.equal(list[0].facilityId, 'BH01')
    assert.equal(list[0].low, 16000)
    assert.equal(list[0].rating, null)
    const accept = { caseId, slotId, acceptedPrice: 16000, accepted: true }
    if (i === 0) {
      // Simulate a storage failure after claiming the slot. The original offer must remain available.
      const mongoose = (await import('mongoose')).default
      const bookings = mongoose.model('CareBookings')
      const save = bookings.create
      try {
        bookings.create = async () => {
          throw Error('Simulated interruption')
        }
        await call('care/bookings', cookie, accept, 'POST', 500)
      } finally {
        bookings.create = save
      }
      assert.equal((await call('care/plans', cookie)).length, 0)
    }
    const { bookingId } = await call('care/bookings', cookie, accept)
    await call('care/bookings', cookie, accept, 'POST', 409)
    const shared = await call('care/bookings', staff)
    assert.doesNotMatch(
      JSON.stringify(shared),
      /owner|budget|caseId|email|20123|problemText|rating/,
    )
    const path = 'care/bookings/' + bookingId
    const vote = { attended: true, rating: 3 + i }
    await call(path + '/rating', cookie, vote, 'PATCH', 404)
    await call(path + '/complete', staff, {}, 'PATCH')
    await call(path + '/rating', patients[(i + 1) % 3], vote, 'PATCH', 404)
    await call(path + '/rating', cookie, vote, 'PATCH')
    await call(path + '/rating', cookie, vote, 'PATCH', 404)
  }
  const partner = (await directory()).find((f) => f.verified)
  assert.equal(partner.rating, 4)
  assert.equal(partner.reviewCount, 3)
  await call('account', patients[2], { confirm: true, password }, 'DELETE')
  assert.equal((await directory()).find((f) => f.verified).rating, null)
  await call('auth/logout', p, {})
  await call('auth/me', p, undefined, 'GET', 401)

  // Exercise the built SPA against this ephemeral API, without sending any external mail or requests.
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
  const page = await browser.newPage()
  page.setDefaultTimeout(9000)
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    const headers = await route.request().allHeaders()
    const response = await fetch(base + url.pathname + url.search, {
      method: route.request().method(),
      headers: { origin, cookie: headers.cookie || '', 'content-type': 'application/json' },
      body: route.request().postDataBuffer() || undefined,
    })
    const out = Object.fromEntries(response.headers)
    delete out['content-encoding']
    await route.fulfill({
      status: response.status,
      headers: out,
      body: Buffer.from(await response.arrayBuffer()),
    })
  })
  await page.goto(origin + '/register')
  const fill = (name, value) => page.fill('[name="' + name + '"]', value)
  const email = 'browser@example.org'
  await fill('email', email)
  await fill('name', 'Browser')
  await fill('password', password)
  await page.click('button[type=submit]')
  await page.waitForSelector('[name=code]')
  await fill('code', mailbox.get(email))
  await page.click('button[type=submit]')
  await page.waitForSelector('.hero')
  assert.equal(await page.evaluate(() => localStorage.getItem('token')), null)
  await page.goto(origin + '/discover?mode=demo')
  await page.getByText('Partner hospital', { exact: true }).first().waitFor()
  assert.equal(await page.getByText('Hospital packages', { exact: true }).count(), 0)
  await page.goto(origin + '/cost/estimate')
  await page.selectOption('[name=procedureId]', 'P1')
  await page.selectOption('[name=rateCode]', 'partner-0')
  await page.getByText('Get estimate', { exact: true }).click()
  await page.getByText('19,500', { exact: false }).first().waitFor()
  await page.getByText('AIIMS Bhopal • hospital rate card', { exact: false }).first().waitFor()
  await page.goto(origin + '/cost/estimate')
  await page.selectOption('[name=procedureId]', 'P9')
  await page.selectOption('[name=rateCode]', 'RK26-P9')
  await page.getByText('Get estimate', { exact: true }).click()
  await page.locator('a[href="https://www.rkhospital.com/cost"]').waitFor()
  await page.getByRole('button', { name: 'Browser' }).click()
  await page.getByText('Sign out', { exact: true }).click()
  await page.waitForSelector('[name=email]')
  await page.reload()
  await page.waitForSelector('[name=email]')
  await page.getByText('Patient', { exact: true }).waitFor()
  await page.getByText('Hospital admin', { exact: true }).waitFor()
  assert.equal(await page.getByText('Platform admin', { exact: true }).count(), 0)
  assert.equal(await page.locator('[name=code]').count(), 0)
  await page.getByText('Forgot password?', { exact: true }).click()
  await page.fill('[name=email]', email)
  await page.locator('form button[type=submit]').click()
  await page.waitForSelector('[name=code]')
  await fill('code', mailbox.get(email))
  const updatedPassword = random()
  await fill('password', updatedPassword)
  await page.locator('form button[type=submit]').click()
  await page
    .getByText('Password updated. Sign in with your new password.', { exact: true })
    .waitFor()
  await page.fill('[name=email]', email)
  await fill('password', updatedPassword)
  await page.locator('form button[type=submit]').click()
  await page.waitForSelector('.hero')
  assert.equal(await page.getByText('Quick demo login', { exact: true }).count(), 0)
  console.log(
    'Production cookie, signup/reset OTP, password login, role selection, transactions, partner directory and privacy passed',
  )
} finally {
  await browser?.close()
  server?.close()
  await close?.()
  await repl.stop()
}

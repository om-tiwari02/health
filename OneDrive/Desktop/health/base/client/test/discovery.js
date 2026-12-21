import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { loginIsolatedPatient } from './isolatedPatient.js'

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
let test
try {
  const page = await browser.newPage({ baseURL: process.env.CLIENT_URL || 'http://localhost:5173' })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const click = (label) => page.getByText(label, { exact: true }).first().click()
  test = await loginIsolatedPatient(page)
  let lists = 0,
    rankings = 0
  page.on('request', (req) => {
    const path = new URL(req.url()).pathname
    if (path === '/api/discover/facilities') lists++
    if (path === '/api/discover/rank') rankings++
  })
  // Simulate the empty 500 from the old development proxy, then retry against the real API.
  await page.route(
    '**/api/discover/facilities?*',
    (route) => route.fulfill({ status: 500, body: '' }),
    { times: 1 },
  )
  await click('Hospitals')
  await page.getByRole('alert').waitFor()
  assert.doesNotMatch(await page.locator('body').innerText(), /JSON|SyntaxError/)
  await click('Try again')
  await page.getByText('Details', { exact: true }).first().waitFor()
  const boxes = page.locator('main input[type=checkbox]')
  assert.equal(await boxes.count(), 7)
  await boxes.nth(0).check()
  await boxes.nth(1).check()
  assert.ok(await page.locator('a[href*="/discover/compare?ids="]').count())
  await click('Search')
  await click('Reset')
  await click('Recommendations')
  await page.getByText('Why?', { exact: false }).first().waitFor()
  await page.getByText('Ordered by straight-line distance.', { exact: false }).waitFor()
  assert.equal(await page.locator('input[type=range]').count(), 0)
  await page.goto('/discover/recommend?mode=demo')
  await page.getByText('Why?', { exact: false }).first().waitFor()
  await page.locator('input[type=range]').first().fill('10')
  await page.locator('input[type=range]').first().fill('20')
  await click('Apply preferences')
  await page.getByText('Why?', { exact: false }).first().waitFor()
  assert.equal(lists, 2)
  assert.equal(rankings, 3)
  await page.route(
    '**/api/auth/me',
    (route) => route.fulfill({ status: 503, body: 'unavailable' }),
    { times: 1 },
  )
  await page.reload()
  await click('Try again')
  await page.getByText('Why?', { exact: false }).first().waitFor()
  assert.deepEqual(errors, [])
  console.log('Discovery retry, request counts and session recovery passed.')
} finally {
  await browser.close()
  await test?.close()
}

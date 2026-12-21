import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { loginIsolatedPatient } from './isolatedPatient.js'
let test
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ baseURL: 'http://localhost:5173' })
page.setDefaultTimeout(12000)
page.on('pageerror', (e) => console.log(e.message.slice(0, 80)))
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 80))
})
try {
  test = await loginIsolatedPatient(page)
  await page.goto('/intake/report')
  await page.waitForSelector('[type=file]')
  const sample = await browser.newPage()
  await sample.setContent('<h1>Hospital invoice</h1><h2>Total INR 17500</h2>')
  for (const [mimeType, name, buffer] of [
    ['application/pdf', 'invoice.pdf', await sample.pdf()],
    [
      'image/png',
      'sample.png',
      await sample.screenshot({ clip: { x: 0, y: 0, width: 560, height: 150 } }),
    ],
  ]) {
    await page.locator('[type=file]').setInputFiles({ mimeType, name, buffer })
    await page.waitForTimeout(1000)
    await page.waitForFunction(
      () =>
        document.querySelector('textarea')?.value.includes('17500') ||
        document.querySelector('[role=alert]'),
      null,
      { timeout: 35000 },
    )
    console.log(name, await page.locator('textarea').inputValue())
    assert.match(await page.locator('textarea').inputValue(), /17500/)
  }
} finally {
  await browser.close()
  await test?.close()
}

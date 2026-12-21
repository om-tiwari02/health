import { sandbox, journey } from '../../server/test/journey.js'
import { chromium } from 'playwright'
import { readdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import accounts from '../../shared/demo.json' with { type: 'json' }
const root = new URL('../../../modules/', import.meta.url)
const modules = []
for (const folder of await readdir(root)) {
  const config = (await import(new URL(folder + '/module.config.js', root))).default
  const pages = (await import(new URL(folder + '/client/routes.js', root))).default
  modules.push({ ...config, pages })
}
const server = await sandbox()
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const errors = []
try {
  const ids = modules.length === 4 ? await journey(server) : { id: 'F1' }
  for (const account of accounts) {
    const page = await browser.newPage({
      baseURL: process.env.CLIENT_URL || 'http://localhost:5173',
      viewport: { width: 390, height: 844 },
    })
    await page.route('**/api/**', async (route) => {
      const url = new URL(route.request().url())
      const response = await route.fetch({ url: server.origin + url.pathname + url.search })
      await route.fulfill({ response })
    })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await page.goto('/')
    if (account.role === 'hospital_admin')
      await page.getByText('Hospital admin', { exact: true }).click()
    await page.locator('input[name=email]').fill(account.email)
    await page.locator('input[name=password]').fill(account.password)
    await page.locator('form button[type=submit]').click()
    await page.waitForSelector('.hero')
    assert.equal(
      await page.locator('.module').count(),
      modules.filter((m) => m.roles.includes(account.role)).length,
    )
    await page.getByText('हिन्दी', { exact: true }).click()
    await page.reload()
    await page.waitForSelector('html[lang=hi] .hero')
    await page.getByText('English', { exact: true }).click()
    const routes = modules.flatMap((m) => m.pages)
    const denied = routes.find((r) => !r.roles.includes(account.role))
    if (denied) {
      await page.goto(denied.path.replace(/:\w+/g, 'demo'))
      await page.getByText('Not allowed', { exact: true }).waitFor()
    }
    for (const route of routes.filter((r) => r.roles.includes(account.role))) {
      if (route.path.match(/:(\w+)/g)?.some((key) => !ids[key.slice(1)])) continue
      const path = route.path.replace(/:(\w+)/g, (_, key) => ids[key])
      await page.goto(path)
      await page.waitForSelector('main h1')
      await page.getByText('Loading…', { exact: true }).first().waitFor({ state: 'hidden' })
      const body = await page.locator('main').innerText()
      assert.doesNotMatch(
        body,
        /Module failed to load|Not allowed|Page unavailable|API unavailable|Something went wrong/,
      )
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
        errors.push('Horizontal overflow ' + path)
      console.log('Rendered', path)
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}

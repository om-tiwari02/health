import { sandbox } from '../../server/test/journey.js'
import accounts from '../../shared/demo.json' with { type: 'json' }

// Keep browser fixtures and their credentials off the shared development database.
export async function loginIsolatedPatient(page) {
  const test = await sandbox()
  try {
    await page.route('**/api/**', async (route) => {
      const url = new URL(route.request().url())
      const response = await route.fetch({ url: test.origin + url.pathname + url.search })
      await route.fulfill({ response })
    })
    await page.goto('/')
    await page.fill('[name=email]', accounts[0].email)
    await page.fill('[name=password]', accounts[0].password)
    await page.locator('form button[type=submit]').click()
    await page.waitForSelector('.hero')
    return test
  } catch (error) {
    await test.close()
    throw error
  }
}

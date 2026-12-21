import { sandbox } from '../../server/test/journey.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const test = await sandbox()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ baseURL: 'http://localhost:5173' })
  await page.route('**/api/**', async (r) => {
    const u = new URL(r.request().url())
    await r.fulfill({ response: await r.fetch({ url: test.origin + u.pathname + u.search }) })
  })
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        window.spokenLanguage = this.lang
        setTimeout(
          () =>
            this.onresult?.({
              resultIndex: 0,
              results: (this.lang === 'hi-IN' ? ['त्वचा पर', 'निशान'] : ['chest', 'pain']).map(
                (transcript) => Object.assign([{ transcript }], { isFinal: true }),
              ),
            }),
          50,
        )
      }
      stop() {
        this.onend?.()
      }
      abort() {
        this.onend?.()
      }
    }
  })
  await page.goto('/')
  const { default: users } = await import('../../shared/demo.json', { with: { type: 'json' } })
  await page.fill('[name=email]', users[0].email)
  await page.fill('[name=password]', users[0].password)
  await page.locator('form button[type=submit]').click()
  await page.waitForSelector('.hero')
  const token = await page.evaluate(() => localStorage.getItem('token'))
  await page.goto('/intake/form')
  await page.getByRole('button', { name: 'Start voice input', exact: true }).waitFor()
  await page.getByLabel('Spoken language').selectOption('hi-IN')
  await page
    .getByText('Allow my browser’s speech service', { exact: false })
    .locator('input')
    .check()
  await page.getByRole('button', { name: 'Start voice input', exact: true }).click()
  await page.waitForFunction(() =>
    document.querySelector('[name=problemText]').value.includes('निशान'),
  )
  assert.equal(await page.evaluate(() => window.spokenLanguage), 'hi-IN')
  assert.equal(await page.inputValue('[name=problemText]'), 'त्वचा पर निशान')
  assert.ok(await page.getByRole('button', { name: 'Create case' }).isDisabled())
  await page.getByRole('button', { name: 'Stop microphone', exact: true }).click()
  await page.fill('[name=budget]', '2000')
  await page.selectOption('[name=procedureId]', 'P9')
  await page.getByText('Affected-area photo (optional)', { exact: true }).click()
  const sample = await browser.newPage()
  await sample.setContent(
    '<div style="width:150px;height:150px;background:blue">Fictional test image</div>',
  )
  const png = await sample.screenshot({ clip: { x: 0, y: 0, width: 200, height: 200 } })
  const upload = page.getByText('Choose affected-area photo', { exact: false }).locator('input')
  await upload.setInputFiles({ name: 'example.png', mimeType: 'image/png', buffer: png })
  await page.getByAltText('Selected affected-area photo').waitFor()
  await page.getByRole('button', { name: 'Remove photo' }).click()
  assert.equal(await page.getByAltText('Selected affected-area photo').count(), 0)
  await upload.setInputFiles({ name: 'example.png', mimeType: 'image/png', buffer: png })
  await page.getByAltText('Selected affected-area photo').waitFor()
  const photo = await page.getByAltText('Selected affected-area photo').getAttribute('src')
  assert.match(photo, /^data:image\/jpeg/)
  await page.check('[name=consent]')
  await page.getByText('Create case', { exact: true }).click()
  await page.waitForURL('**/intake/case/*')
  await page.getByText('View attached photo', { exact: true }).click()
  assert.equal(await page.getByAltText('Your attached photo').getAttribute('src'), photo)
  const id = page.url().split('/').pop()
  const mongoose = (await import('mongoose')).default
  const stored = await mongoose.connection.db.collection('intake_cases').findOne({ caseId: id })
  assert.ok(stored.sealedText && !JSON.stringify(stored).includes(photo.slice(0, 80)))
  const cases = await test.call('intake/cases', token)
  assert.ok(cases.every((c) => !c.photo))
  const { token: other } = await test.call('auth/login', null, users[1])
  await test.call('intake/cases/' + id, other, undefined, 'GET', 403)
  await test.call(
    'intake/photo-review',
    token,
    { text: 'chest pain', photo, consent: true },
    'POST',
    409,
  )
  await page.goto('/intake/chat')
  await page.getByLabel('Spoken language').selectOption('en-IN')
  await page
    .getByText('Allow my browser’s speech service', { exact: false })
    .locator('input')
    .check()
  await page.getByRole('button', { name: 'Start voice input' }).click()
  await page.waitForURL('**/intake/emergency')
  await test.call('account', token, { confirm: true, password: users[0].password }, 'DELETE')
  assert.equal(
    await mongoose.connection.db.collection('intake_cases').countDocuments({ caseId: id }),
    0,
  )
  console.log(
    'Simulated Hindi & English voice, photo resize, encryption, ownership, deletion and emergency routing passed',
  )
} finally {
  await browser.close()
  await test.close()
}

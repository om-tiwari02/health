import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import dotenv from 'dotenv'
test('the shareable environment template contains no credentials', () => {
  const template = dotenv.parse(readFileSync(new URL('../../../.env.example', import.meta.url)))
  for (const key of [
    'MONGO_URI',
    'MONGODB_URI',
    'JWT_SECRET',
    'REPORT_KEY',
    'GROQ_API_KEY',
    'SMTP_USER',
    'SMTP_PASS',
    'SMTP_FROM',
  ]) {
    assert.ok(template[key] === '', key + ' must be blank in the example file')
  }
  for (const [key, value] of Object.entries(template)) {
    if (/PASS|PASSWORD|SECRET|KEY|TOKEN|URI|USERNAME|EMAIL/.test(key))
      assert.ok(!value, 'Empty sensitive values before sharing the template')
  }
  assert.equal(template.VITE_USE_MOCKS, 'false')
})

import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import { createGateway } from '../vercel.js'

const missing = process.argv.includes('--missing')
const repl = missing ? null : await MongoMemoryReplSet.create({ replSet: { count: 1 } })
const random = () => randomBytes(32).toString('hex')
Object.assign(process.env, {
  NODE_ENV: 'production',
  VERCEL: '1',
  VERCEL_ENV: 'production',
  VERCEL_PROJECT_PRODUCTION_URL: 'care.example.org',
  APP_ORIGIN: '',
  MONGO_URI: repl?.getUri('gateway_test') || 'mongodb://127.0.0.1:1/unreachable',
  JWT_SECRET: random(),
  REPORT_KEY: missing ? '' : random(),
  SMTP_USER: 'test@example.org',
  SMTP_FROM: 'test@example.org',
  SMTP_PASS: missing ? '' : random(),
  SMTP_HOST: 'smtp.example.org',
  SMTP_GMAIL_LOCAL: 'true',
  SMTP_PREVIEW: 'false',
  VITE_USE_MOCKS: 'false',
})
const server = createGateway().listen(0, '127.0.0.1')
try {
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port
  const get = (path, options) => fetch(url + path, options)
  const [health, second] = await Promise.all([get('/readyz'), get('/readyz')])
  assert.equal(health.status, missing ? 503 : 200)
  assert.equal(second.status, health.status)
  assert.equal((await health.json()).ok, !missing)
  assert.equal((await get('/api/auth/me')).status, 401)
  const login = await get('/api/auth/login', {
    method: 'POST',
    headers: { origin: 'https://care.example.org', 'content-type': 'application/json' },
    body: '{}',
  })
  assert.equal(login.status, missing ? 503 : 400)
  const result = await login.json()
  assert.equal(result.error.code, missing ? 'API_UNAVAILABLE' : 'INVALID_INPUT')
  assert.doesNotMatch(JSON.stringify(result), /REPORT_KEY|SMTP_PASS|mongodb/i)
  const home = await get('/')
  assert.equal(home.status, 200)
  assert.match(await home.text(), /id="root"/)
  assert.ok(home.headers.has('content-security-policy'))
  assert.equal((await get('/intake/form')).status, 200)
  assert.match((await get('/favicon.ico')).headers.get('content-type'), /image\/svg/)
  console.log('Vercel gateway passed', missing ? 'missing secrets' : 'configured replica set')
} finally {
  server.close()
  if (repl) {
    const { default: mongoose } = await import('mongoose')
    await mongoose.disconnect()
    await repl.stop()
  }
}

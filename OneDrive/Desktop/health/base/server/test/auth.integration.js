import { MongoMemoryServer } from 'mongodb-memory-server-core'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const db = await MongoMemoryServer.create()
const temp = await mkdtemp(join(tmpdir(), 'care-auth-'))
Object.assign(process.env, {
  LOCALAPPDATA: temp,
  MONGO_URI: db.getUri(),
  NODE_ENV: 'test',
  SMTP_PREVIEW: 'true',
  SMTP_HOST: '',
})
const { createApp } = await import('../app.js')
const { connectDB, closeDB } = await import('../db.js')
const { User, Profile } = await import('../models.js')
await connectDB()
const server = (await createApp()).listen(0, '127.0.0.1')
try {
  await new Promise((resolve) => server.once('listening', resolve))
  const url = 'http://127.0.0.1:' + server.address().port + '/api/auth/'
  const credentials = {
    name: 'Test',
    email: 'test@example.com',
    role: 'hospital_admin',
    password: 'OnlySample123!',
  }
  const code = async () =>
    (await readFile(join(temp, '.care-navigator', 'mail', 'latest.eml'), 'utf8')).match(
      /code is (\d{6})/,
    )[1]
  const request = (path, input) =>
    fetch(url + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
  assert.equal((await request('register', credentials)).status, 401)
  await request('register/code', { email: credentials.email })
  const signupCode = await code()
  const created = await request('register', { ...credentials, code: signupCode })
  assert.equal(created.status, 201)
  const { data } = await created.json()
  assert.equal(data.user.role, 'patient')
  const user = await User.findById(data.user.id).select('+passwordHash')
  assert.notEqual(user.passwordHash, credentials.password)
  assert.equal((await Profile.findOne({ userId: user.id })).consentGiven, false)
  assert.equal((await request('register', { ...credentials, code: signupCode })).status, 409)
  assert.equal((await request('login', { ...credentials, password: 'InvalidPass' })).status, 401)
  assert.equal((await request('login', { ...credentials, portal: 'hospital_admin' })).status, 401)
  assert.equal((await request('login', { ...credentials, portal: 'patient' })).status, 200)
  await request('password/reset/code', { email: credentials.email })
  const resetCode = await code()
  const reset = await request('password/reset', {
    email: credentials.email,
    code: resetCode,
    password: 'NewSample123!',
  })
  assert.equal(reset.status, 200)
  assert.equal(
    (
      await request('password/reset', {
        email: credentials.email,
        code: resetCode,
        password: 'AnotherSample123!',
      })
    ).status,
    401,
  )
  const signedIn = await request('login', {
    ...credentials,
    password: 'NewSample123!',
    portal: 'patient',
  })
  assert.equal(signedIn.status, 200)
  assert.equal((await request('otp/request', { email: credentials.email })).status, 404)
  const { data: session } = await signedIn.json()
  const result = await fetch(url + 'me', {
    headers: { Authorization: 'Bearer ' + session.token },
  })
  assert.deepEqual((await result.json()).data, session.user)
  console.log(
    'Signup OTP, role selection, password reset, password hashing, duplicate email and session verified',
  )
} finally {
  server.close()
  await closeDB()
  await db.stop()
  await rm(temp, { recursive: true, force: true })
}

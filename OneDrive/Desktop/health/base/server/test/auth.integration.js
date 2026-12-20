import { MongoMemoryServer } from 'mongodb-memory-server-core'
import assert from 'node:assert/strict'
import { createApp } from '../app.js'
import { connectDB, closeDB } from '../db.js'
import { User, Profile } from '../models.js'
const db = await MongoMemoryServer.create()
process.env.MONGO_URI = db.getUri()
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
  const request = (path, input) =>
    fetch(url + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
  const created = await request('register', credentials)
  assert.equal(created.status, 201)
  const { data } = await created.json()
  assert.equal(data.user.role, 'patient')
  const user = await User.findById(data.user.id).select('+passwordHash')
  assert.notEqual(user.passwordHash, credentials.password)
  assert.equal((await Profile.findOne({ userId: user.id })).consentGiven, false)
  assert.equal((await request('register', credentials)).status, 409)
  assert.equal((await request('login', { ...credentials, password: 'InvalidPass' })).status, 401)
  assert.equal((await request('login', credentials)).status, 200)
  const result = await fetch(url + 'me', { headers: { Authorization: 'Bearer ' + data.token } })
  assert.deepEqual((await result.json()).data, data.user)
  console.log(
    'Registration, password hashing, duplicate email, incorrect password, profile defaults and /me verified',
  )
} finally {
  server.close()
  await closeDB()
  await db.stop()
}

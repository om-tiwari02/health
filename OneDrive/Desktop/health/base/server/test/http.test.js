import test from 'node:test'
import assert from 'node:assert/strict'
import { errorHandler } from '../http.js'

test('database connectivity failures return JSON without connection details', () => {
  const res = {
    status(code) {
      assert.equal(code, 503)
      return this
    },
    json(data) {
      return data
    },
  }
  const response = errorHandler(
    Object.assign(new Error('private hostname'), { name: 'MongoServerSelectionError' }),
    {},
    res,
  )
  assert.equal(response.ok, false)
  assert.equal(response.error.code, 'DATABASE_UNAVAILABLE')
  assert.doesNotMatch(response.error.message, /private hostname/)
})

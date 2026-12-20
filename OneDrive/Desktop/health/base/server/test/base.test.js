import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, mkdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { collectionName } from '../db.js'
import { mountModules } from '../loader.js'
import { createApp } from '../app.js'
test('collections are namespaced', () => {
  assert.equal(collectionName('m2-cost', 'model_meta'), 'cost_model_meta')
  assert.equal(collectionName('care', 'slots'), 'care_slots')
  assert.throws(() => collectionName('care', '../slots'))
})
test('broken module leaves siblings available', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'care-test-'))
  try {
    for (const id of ['broken', 'working']) {
      await mkdir(join(dir, id, 'server'), { recursive: true })
      await writeFile(join(dir, id, 'package.json'), '{"type":"module"}')
      await writeFile(
        join(dir, id, 'module.config.js'),
        "export default {id:'" + id + "',apiPrefix:'/api/" + id + "'}",
      )
    }
    await writeFile(
      join(dir, 'working', 'server', 'index.js'),
      'export default function router(){}',
    )
    const mounted = []
    await mountModules({ use: (path) => mounted.push(path) }, dir)
    assert.deepEqual(mounted, ['/api/working'])
  } finally {
    await rm(dir, { force: true, recursive: true })
  }
})
test('authentication and error envelopes', async () => {
  const server = (await createApp()).listen(0, '127.0.0.1')
  try {
    await new Promise((resolve) => server.once('listening', resolve))
    for (const [path, status] of [
      ['/auth/me', 401],
      ['/missing', 404],
    ]) {
      const res = await fetch('http://127.0.0.1:' + server.address().port + '/api' + path)
      assert.equal(res.status, status)
      const body = await res.json()
      assert.equal(body.ok, false)
      assert.ok(body.error.message && body.error.code)
    }
  } finally {
    server.close()
  }
})

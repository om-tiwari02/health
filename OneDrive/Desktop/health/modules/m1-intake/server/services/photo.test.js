import test from 'node:test'
import assert from 'node:assert/strict'
import { photoData, inspectPhoto } from './photo.js'
test('photo validation rejects other MIME types, URLs and oversized bodies', () => {
  for (const data of [
    'https://example.org/p.jpg',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'data:image/jpeg;base64,AAAA',
    'x'.repeat(350001),
  ])
    assert.throws(() => photoData(data))
  assert.equal(photoData(''), '')
})
test('photo review exposes fixed features only and requires consent', async () => {
  const saved = process.env.GROQ_API_KEY
  process.env.GROQ_API_KEY = 'test-api-key'
  const photo =
    'data:image/jpeg;base64,' + Buffer.from([255, 216, 0, 0, 0, 0, 255, 217]).toString('base64')
  const send = async () =>
    new Response(
      JSON.stringify({
        choices: [
          {
            finish_reason: 'stop',
            message: {
              content: JSON.stringify({
                quality: 'clear',
                redness: 'visible',
                swelling: 'uncertain',
                skinBreak: 'uncertain',
                diagnosis: 'must be discarded',
              }),
            },
          },
        ],
      }),
    )
  try {
    await assert.rejects(() => inspectPhoto({ photo }, send), /consent/)
    const result = await inspectPhoto({ photo, consent: true }, send)
    assert.equal(result.redness, 'visible')
    assert.equal(result.diagnosis, undefined)
    await assert.rejects(
      () => inspectPhoto({ photo, consent: true }, async () => new Response('{}', { status: 429 })),
      /unavailable/,
    )
  } finally {
    if (saved === undefined) delete process.env.GROQ_API_KEY
    else process.env.GROQ_API_KEY = saved
  }
})

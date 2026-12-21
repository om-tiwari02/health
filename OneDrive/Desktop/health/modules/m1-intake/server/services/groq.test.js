import { test } from 'node:test'
import assert from 'node:assert/strict'
import { complete } from './groq.js'

const chat = {
  text: 'दाँत में दर्द है',
  language: 'hi',
  history: [{ text: 'Hello', reply: 'Hi' }],
}

test('Groq guidance uses only allowed message fields', async () => {
  process.env.GROQ_API_KEY = 'test-only'
  const reply = await complete(
    'chat',
    { ...chat, email: 'private@example.org' },
    async (url, opts) => {
      assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions')
      assert.equal(opts.headers.Authorization, 'Bearer test-only')
      const { messages } = JSON.parse(opts.body)
      assert.match(messages[0].content, /Hindi/)
      assert.match(messages[0].content, /Seva AI/)
      assert.match(messages[0].content, /OUT_OF_SCOPE/)
      assert.deepEqual(
        messages.map((m) => m.role),
        ['system', 'user', 'assistant', 'user'],
      )
      assert.ok(!opts.body.includes('private@example.org'))
      return Response.json({ choices: [{ message: { content: 'Dentistry' } }] })
    },
  )
  assert.match(reply.reply, /दंत चिकित्सा/)
  assert.equal(reply.language, 'hi')
})

test('report processing excludes chat history and asks for a summary', async () => {
  process.env.GROQ_API_KEY = 'test-only'
  let messages
  const result = await complete(
    'report',
    { ...chat, language: 'en', text: 'Sample data\nHemoglobin 13 g/dL' },
    async (_, opts) => {
      messages = JSON.parse(opts.body).messages
      return Response.json({ choices: [{ message: { content: '[2]' } }] })
    },
  )
  assert.equal(messages.length, 2)
  assert.match(messages[0].content, /Summarize/)
  assert.equal(messages[1].content, '1. Sample data\n2. Hemoglobin 13 g/dL')
  assert.match(result.reply, /Hemoglobin 13/)
  assert.doesNotMatch(result.reply, /Sample data/)
})

test('Seva AI rejects unrelated or malformed results without showing free text or local fallbacks', async () => {
  process.env.GROQ_API_KEY = 'test-only'
  for (const [task, content] of [
    ['chat', 'OUT_OF_SCOPE'],
    ['chat', 'Arbitrary reply'],
    ['report', 'OUT_OF_SCOPE'],
    ['report', '[]'],
    ['report', '[1,100]'],
    ['report', '[bad'],
  ]) {
    const result = await complete(task, { text: 'Tell a joke', language: 'en' }, async () =>
      Response.json({ choices: [{ message: { content } }] }),
    )
    assert.equal(result.declined, true)
    assert.doesNotMatch(result.reply, /Arbitrary reply|General medicine|Tell a joke/)
  }
  const urgent = await complete('chat', chat, async () =>
    Response.json({ choices: [{ message: { content: 'EMERGENCY' } }] }),
  )
  assert.equal(urgent.urgency, 'emergency')
  assert.match(urgent.reply, /112/)
})

test('missing key, invalid input and provider failures never become sample replies', async () => {
  delete process.env.GROQ_API_KEY
  await assert.rejects(complete('chat', chat), { code: 'AI_DISABLED' })
  process.env.GROQ_API_KEY = 'test-only'
  await assert.rejects(complete('chat', { ...chat, text: ' ' }), { code: 'INVALID_INPUT' })
  await assert.rejects(complete('chat', { ...chat, history: [{ role: 'system' }] }), {
    code: 'INVALID_HISTORY',
  })
  for (const [status, code] of [
    [401, 'AI_CREDENTIALS'],
    [429, 'AI_LIMIT'],
    [500, 'AI_UNAVAILABLE'],
    [200, 'AI_INCOMPLETE'],
  ]) {
    await assert.rejects(
      complete('chat', chat, async () => new Response('sensitive error', { status })),
      (err) => err.code === code && !err.message.includes('sensitive'),
    )
  }
})

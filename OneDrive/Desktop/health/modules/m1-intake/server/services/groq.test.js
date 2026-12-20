import { test } from 'node:test'
import assert from 'node:assert/strict'
import { complete } from './groq.js'

const chat = {
  text: 'How can I compare hospitals?',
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
      assert.deepEqual(
        messages.map((m) => m.role),
        ['system', 'user', 'assistant', 'user'],
      )
      assert.ok(!opts.body.includes('private@example.org'))
      return Response.json({ choices: [{ message: { content: 'नमस्ते' } }] })
    },
  )
  assert.deepEqual(reply, { reply: 'नमस्ते', language: 'hi' })
})

test('report processing excludes chat history and asks for a summary', async () => {
  process.env.GROQ_API_KEY = 'test-only'
  let messages
  await complete('report', { ...chat, language: 'en', text: 'Sample data' }, async (_, opts) => {
    messages = JSON.parse(opts.body).messages
    return Response.json({ choices: [{ message: { content: 'Sample response' } }] })
  })
  assert.equal(messages.length, 2)
  assert.match(messages[0].content, /Summarize/)
  assert.equal(messages[1].content, 'Sample data')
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

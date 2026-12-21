import test from 'node:test'
import assert from 'node:assert/strict'
import { lookup } from './groq.js'
import { answerQuestion } from './navigation.js'
import { findTerms } from '../../terms.js'
process.env.GROQ_API_KEY = 'test-only'
const response = (content) => Response.json({ choices: [{ message: { content } }] })

test('a public term can be explained without sending private report text or values', async () => {
  const terms = findTerms('Patient Fictional Person, 9876543210. D-dimer 835 HIGH')
  assert.deepEqual(terms, ['d-dimer-test'])
  let calls = 0
  const send = async (url, opts) => {
    calls++
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions')
    const { messages } = JSON.parse(opts.body)
    assert.deepEqual(
      messages.map((x) => x.role),
      ['system', 'user'],
    )
    assert.equal(messages[1].content, 'D-Dimer Test')
    assert.doesNotMatch(opts.body, /Fictional|9876543210|835|HIGH/)
    return response('D-dimer is a protein fragment produced when a blood clot breaks down.')
  }
  const result = await lookup('term', terms[0], 'en', send)
  assert.match(result.meaning, /protein fragment/)
  assert.deepEqual(await lookup('term', terms[0], 'en', send), result)
  assert.equal(calls, 1)
})
test('chat sends only a fixed specialty question when local guidance is missing', async () => {
  let calls = 0
  const send = async (_, opts) => {
    calls++
    assert.equal(JSON.parse(opts.body).messages[1].content, 'Kidney stones')
    assert.doesNotMatch(opts.body, /example.org|private history|contact me/)
    return response('Urology')
  }
  const result = await answerQuestion(
    'kidney stone, contact me at name@example.org',
    'en',
    'private history',
    send,
  )
  assert.match(result.reply, /Urology/)
  assert.equal(result.assisted, true)
  for (const text of [
    'cricket',
    'rct karana hai',
    'hello',
    'paracetamol price',
    'what is HbA1c',
    'how to book a slot',
  ])
    await answerQuestion(text, 'en', '', send)
  assert.equal(calls, 1)
})
test('arbitrary identifiers, unsupported directions, provider failures and opt-out fail closed', async () => {
  let calls = 0
  const send = async () => {
    calls++
    return response('Take medicine now.')
  }
  assert.equal(await lookup('term', 'not-a-public-id', 'en', send), null)
  assert.equal(await lookup('term', '__proto__', 'en', send), null)
  assert.equal(calls, 0)
  assert.equal(await lookup('term', 'hematocrit-test', 'en', send), null)
  assert.equal(
    await lookup(
      'term',
      'hematocrit-test',
      'en',
      async () => new Response('blocked', { status: 429 }),
    ),
    null,
  )
  delete process.env.GROQ_API_KEY
  assert.equal(await lookup('term', 'hematocrit-test', 'en', send), null)
  assert.equal(calls, 1)
})

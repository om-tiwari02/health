import test from 'node:test'
import assert from 'node:assert/strict'
import { injuryRisk } from '../../../../base/shared/injury.js'
import { redFlag, canDiscussTiming, specialtyFor } from '../../../../base/shared/safety.js'
import { answerQuestion } from './navigation.js'
import { matchTopic } from './topicIndex.js'
process.env.GROQ_API_KEY = 'test-only'

test('possible fractures receive urgent local guidance without a network request', async () => {
  let calls = 0
  const send = async () => {
    calls++
    throw Error()
  }
  for (const text of [
    'मेरा हाथ टूट गया',
    'मेरी कलाई टूट गई',
    'पैर की हड्डी टूट गई है',
    'mera hath tut gya',
    'mera haath toot gaya',
    'hand fracture',
    'I broke my arm',
    'my wrist is broken',
  ]) {
    const result = await answerQuestion(text, 'hi', undefined, send)
    assert.equal(result.urgency, 'urgent', text)
    assert.match(result.reply, /अभी.*अस्पताल/)
    assert.match(result.reply, /112/)
    assert.equal(
      canDiscussTiming({ procedureId: 'P3', urgency: 'planned', problemText: text }),
      false,
    )
  }
  for (const text of [
    'हाथ में चोट है और उंगलियां सुन्न हैं',
    'my arm is bent',
    'हड्डी बाहर है',
    'broken arm with tingling',
    'fracture with heavy bleeding',
  ]) {
    assert.ok(redFlag(text), text)
    assert.equal((await answerQuestion(text, 'en', undefined, send)).urgency, 'emergency')
  }
  assert.equal(calls, 0)
})

test('past injuries and unrelated phrases do not become new fractures', () => {
  for (const t of [
    'मेरा हाथ टूट गया था',
    'मेरा फोन टूट गया',
    'an old hand fracture',
    'my phone broke',
    'no fracture in wrist',
    'हाथ में दर्द है',
  ])
    assert.equal(injuryRisk(t), null, t)
  assert.equal(specialtyFor('हाथ में दर्द है').en, 'Orthopaedics')
})
test('topic index handles Hindi, treatment questions, and uncertain spelling', async () => {
  assert.equal(matchTopic('मुझे पीलिया है').id, 'jaundice')
  assert.equal(matchTopic('dengu').id, 'dengue')
  assert.ok(matchTopic('diabties').suggested)
  const prompts = []
  const send = async (_, opts) => {
    const name = JSON.parse(opts.body).messages.at(-1).content
    prompts.push(name)
    return Response.json({
      choices: [
        { message: { content: name === 'Angioplasty' ? 'Cardiology' : 'General medicine' } },
      ],
    })
  }
  const info = await answerQuestion('angioplasty treatment', 'en', undefined, send)
  assert.match(info.reply, /Cardiology/)
  assert.match(info.reply, /benefits/)
  const result = await answerQuestion(
    'unknown private person 9012345678, gardan me jalan',
    'hi',
    undefined,
    send,
  )
  assert.equal(result.assisted, true)
  assert.deepEqual(prompts, [
    'Angioplasty',
    'Unspecified health concern • Neck • Burning sensation',
  ])
  const other = await answerQuestion('अस्पष्ट सवाल', 'hi', undefined, async (_, opts) => {
    prompts.push(JSON.parse(opts.body).messages.at(-1).content)
    return Response.json({ choices: [{ message: { content: 'unclear' } }] })
  })
  assert.equal(prompts.at(-1), 'Unspecified health concern')
  assert.ok(other.declined)
})

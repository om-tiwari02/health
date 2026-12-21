import test from 'node:test'
import assert from 'node:assert/strict'
import { navigateConcern } from './navigation.js'
import { providerStatus } from './providers.js'
import { redFlag } from '../../../../base/shared/safety.js'
import { reportReply } from '../../../../base/shared/guidance.js'

test('Hindi, Hinglish and English questions have distinct, actionable replies', () => {
  const results = [
    ['sar mai dard or chakr aate hai', /सिरदर्द और चक्कर/],
    ['alzaimer', /अल्ज़ाइमर/],
    ['paracetamol kine ki hai', /₹4\.15/],
    ['rct krwani hai', /रूट कैनाल/],
    ['दांत में दर्द है', /दंत चिकित्सा/],
    ['आयुष्मान योजना', /दस्तावेज़/],
  ].map(([text, pattern]) => {
    const result = navigateConcern(text, 'hi')
    assert.match(result.reply, pattern)
    assert.ok(result.action)
    return result.reply
  })
  assert.equal(new Set(results).size, results.length)
  assert.ok(navigateConcern('tell me about cricket', 'en').declined)
  assert.match(navigateConcern('3 din', 'en', undefined, 'sar mai dard').reply, /episodes/)
  assert.ok(redFlag('achanak sir me tez dard'))
  assert.ok(redFlag('अचानक सिर में दर्द'))
})
test('price comparisons keep the historical source and avoid strength or form mismatches', () => {
  const quote = navigateConcern('price?', 'en', undefined, 'paracetamol 500 mg')
  assert.match(quote.reply, /Indicative estimate.*BPPI/)
  assert.match(quote.source, /janaushadhi.gov.in/)
  for (const text of [
    'paracetamol 650 mg cost',
    'paracetamol syrup price',
    'unknown medicine price',
    'paracetamol dose',
  ])
    assert.doesNotMatch(navigateConcern(text, 'en').reply, /₹/)
})
test('Automatic text assistance and photo access are distinct and an explicit opt-out wins', () => {
  const env = {
    NODE_ENV: 'production',
    VERCEL: '1',
    VERCEL_ENV: 'production',
    GROQ_API_KEY: 'test-only',
  }
  assert.deepEqual(providerStatus(env), { groq: true, photo: false })
  assert.equal(providerStatus({ ...env, GROQ_API_KEY: '' }).groq, false)
  assert.equal(providerStatus({ ...env, ALLOW_EXTERNAL_AI: 'false' }).groq, false)
  assert.equal(providerStatus({ ...env, VERCEL_ENV: 'preview' }).groq, false)
  assert.ok(providerStatus({ ...env, ALLOW_EXTERNAL_AI: 'true' }).photo)
})
test('reports explain detected tests and do not label unflagged values normal', () => {
  assert.match(reportReply('HbA1c 7% High', 'en'), /three months/)
  assert.match(reportReply('Glucose 95 mg/dL', 'hi'), /खाली पेट/)
  assert.match(reportReply('a cricket score', 'en'), /could not identify/)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { redFlag, canDiscussTiming } from '../../shared/safety.js'
import { specialtyReply, reportReply } from '../../shared/guidance.js'
import { billTotal, duplicates } from '../../shared/bill.js'
test('elective timing requires planned urgency and no reported danger', () => {
  const c = { urgency: 'planned', procedureId: 'P1' }
  assert.equal(canDiscussTiming(c), true)
  for (const problemText of [
    'unable to speak',
    'high fever',
    'साँस लेने में दिक्कत',
    'सीने में दर्द',
    'bleeding',
    'behosh',
    'saans nahi aa rahi',
  ]) {
    assert.ok(redFlag(problemText), problemText)
    assert.equal(canDiscussTiming({ ...c, problemText }), false)
  }
  assert.equal(canDiscussTiming({ ...c, urgency: 'soon' }), false)
  assert.equal(canDiscussTiming({ ...c, procedureId: 'P7' }), false)
})
test('provider output is restricted to known vocabulary and supplied lines', () => {
  assert.match(specialtyReply('tooth pain', 'en', 'invented advice'), /Dentistry/)
  const text = reportReply('Hemoglobin 10 g/dL\nRBC 3', 'hi', ['invented advice', 88])
  assert.match(text, /ऑक्सीजन/)
  assert.doesNotMatch(text, /invented/)
})
test('a later invoice total takes precedence over subtotal', () => {
  const bill = 'Test 500\nTest 500\nSubtotal 1000\nGrand Total INR 1,050.50'
  assert.equal(billTotal(bill), '1050.50')
  assert.deepEqual(duplicates(bill), [[1, 2]])
})

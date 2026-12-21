import { prepareBills } from './importBills.js'
import { validateSummary } from './observed.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fit } from './observed.js'
import { lineChecks, schedules } from '../schedules.js'
test('price cohorts use held-out amounts only for performance metrics', () => {
  const group = {
    city: 'Bhopal',
    source: 'synthetic sample',
    hospital: 'Private',
    procedureId: 'P4',
    room: 'General',
    training: Array.from({ length: 50 }, (_, i) => 100 * (i + 1)),
    validation: Array(10).fill(2500),
  }
  const a = fit(group),
    b = fit({ ...group, validation: Array(10).fill(6500) })
  assert.deepEqual([a.low, a.high, a.error, a.coverage], [1000, 4000, 0, 100])
  assert.deepEqual([b.low, b.high, b.error, b.coverage], [1000, 4000, 4000, 0])
  assert.throws(() => fit({ ...group, name: 'Reject extra fields' }))
  assert.throws(() => fit({ ...group, validation: [] }))
})
test('published codes cover every procedure, exact unit prices only', () => {
  assert.equal(new Set(schedules.map((x) => x.procedureId)).size, 10)
  assert.equal(new Set(schedules.map((x) => x.code)).size, schedules.length)
  const matches = lineChecks(
    'RI089 2,500\nRI090 qty 2 total 9500\nOP099 Unit rate 12500\nUnknown 5000',
  )
  assert.deepEqual(
    matches.map((x) => x.excess),
    [25, 440],
  )
})

test('billing CSV holds out later months and excludes individual prices from the saved model', () => {
  const lines = [
    'month,city,procedureId,hospital,room,amount',
    ...Array(10).fill('2025-07,Bhopal,P1,Private,General,18000'),
    ...Array(30).fill('2025-06,Bhopal,P1,Private,General,15000'),
  ]
  const csv = lines.join('\n')
  const [s] = prepareBills(csv, '2025-07')
  assert.equal(validateSummary(s).median, 15000)
  assert.equal(s.error, 3000)
  assert.equal(s.coverage, 0)
  assert.ok(!('training' in s || 'validation' in s))
  assert.throws(() => prepareBills(lines.slice(0, -1).join('\n'), '2025-07'))
  assert.throws(() => prepareBills(csv.replace('amount', 'amount,patient'), '2025-07'))
  assert.throws(() => prepareBills(csv.replace('Bhopal', 'Invalid'), '2025-07'))
  assert.throws(() => validateSummary({ ...s, patient: 'x' }))
  assert.throws(() => validateSummary({ ...s, coverage: 101 }))
})

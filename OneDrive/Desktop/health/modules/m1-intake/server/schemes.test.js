import test from 'node:test'
import assert from 'node:assert/strict'
import { screen, comparison, answers } from '../schemes.js'
test('PM-JAY age, regional screening and outpatient exclusion stay distinct', () => {
  const data = { age: 70, setting: 'admission', mp: 'yes', category: 'food', card: 'yes' }
  assert.equal(screen(data).length, 1)
  assert.match(screen(data)[0].name, /70/)
  assert.equal(screen({ ...data, setting: 'opd' })[0].scenario, false)
  assert.equal(screen({ age: 69, setting: 'admission' })[0].scenario, false)
  assert.match(screen({ ...data, age: 69 })[0].name, /Niramayam/)
  assert.equal(answers({ category: 'sambal', aadhaar: 'ignore' }).category, '')
  assert.equal('aadhaar' in answers({ aadhaar: 'ignore' }), false)
  assert.match(screen({ age: 70 }, 'hi')[0].documents, /आधार/)
})
test('MP delivery compares only one cashless route and separate cash assistance', () => {
  const input = {
    procedureId: 'P7',
    mp: 'yes',
    delivery: 'public',
    area: 'urban',
    card: 'yes',
    setting: 'admission',
  }
  assert.equal(screen(input).find((r) => r.kind === 'jsy').grant, 1000)
  assert.equal(screen({ ...input, area: 'rural' }).find((r) => r.kind === 'jsy').grant, 1400)
  assert.equal(screen(input).filter((r) => r.scenario).length, 1)
  assert.equal(screen({ ...input, delivery: 'private' }).find((r) => r.kind === 'jsy').grant, null)
  assert.equal(
    screen({ ...input, procedureId: 'P4' }).some((r) => r.kind === 'jsy'),
    false,
  )
})
test('Cash comparisons never count a reimbursement tariff or negative costs', () => {
  const guide = { low: 15000, high: 40000 }
  assert.deepEqual(comparison({ guide, quote: '', remaining: '18000' }), { low: 0, high: 22000 })
  assert.equal(comparison({ guide, quote: '200', remaining: '201' }), null)
  assert.equal(comparison({ quote: '', remaining: '0' }), null)
  assert.equal(comparison({ quote: '900000', remaining: '0', pmjay: true }).high, 500000)
  assert.deepEqual(comparison({ quote: '25000', remaining: '2000' }), { low: 23000, high: 23000 })
})

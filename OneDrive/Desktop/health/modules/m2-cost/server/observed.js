import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { localDir } from '../../../base/server/config.js'
import { category, room } from './pricing.js'

// Offline, operator-supplied cost cohorts. Only summaries leave this service.
// Empirical quantiles fit the check-loss minimizer for each categorical group.
export function fit(group) {
  if (
    !group ||
    Object.keys(group).sort().join(',') !==
      'city,hospital,procedureId,room,source,training,validation' ||
    group.city !== 'Bhopal' ||
    !Object.hasOwn(category, group.hospital) ||
    !Object.hasOwn(room, group.room) ||
    !/^P(10|[1-9])$/.test(group.procedureId) ||
    typeof group.source !== 'string' ||
    !group.source.trim() ||
    group.source.length > 100
  )
    throw Error('Invalid cost cohort')
  const valid = (values, min) =>
    Array.isArray(values) &&
    values.length >= min &&
    values.every((n) => Number.isSafeInteger(n) && n > 0 && n <= 100000000)
  if (!valid(group.training, 30) || !valid(group.validation, 10))
    throw Error('Provide separate integer INR samples for training and validation')
  const { training, validation, ...keys } = group
  const sorted = [...training].sort((a, b) => a - b)
  const quantile = (q) => sorted[Math.ceil(q * sorted.length) - 1]
  const low = quantile(0.2),
    high = quantile(0.8),
    median = quantile(0.5)
  const coverage = Math.round(
    (100 * validation.filter((x) => x >= low && x <= high).length) / validation.length,
  )
  const error = Math.round(
    validation.reduce((sum, x) => sum + Math.abs(x - median), 0) / validation.length,
  )
  return {
    ...keys,
    low,
    high,
    median,
    coverage,
    error,
    n: training.length,
    test: validation.length,
  }
}
export function validateSummary(group) {
  const { city, procedureId, hospital, source, n, test, low, high, median, coverage, error } = group
  if (
    ![group.room, procedureId, hospital, source].every((v) => typeof v === 'string') ||
    Object.keys(group).length !== 12 ||
    city !== 'Bhopal' ||
    !/^P(10|[1-9])$/.test(procedureId) ||
    !Object.hasOwn(category, hospital) ||
    !Object.hasOwn(room, group.room) ||
    !/^Imported billing history • validation from 20\d\d-(0[1-9]|1[0-2])$/.test(source) ||
    ![n, test, low, high, median, coverage, error].every(Number.isSafeInteger) ||
    n < 30 ||
    test < 10 ||
    low <= 0 ||
    high > 100000000 ||
    low > median ||
    median > high ||
    coverage < 0 ||
    coverage > 100 ||
    error < 0 ||
    error > 100000000
  )
    throw Error('Invalid cost model')
  return group
}
function load() {
  try {
    let groups
    try {
      groups = JSON.parse(readFileSync(join(localDir, 'cost-model.json'), 'utf8')).map(
        validateSummary,
      )
    } catch (err) {
      if (err.code !== 'ENOENT') throw err
      groups = JSON.parse(readFileSync(join(localDir, 'cost-cohorts.json'), 'utf8')).map(fit)
    }
    if (
      new Set(groups.map((g) => [g.procedureId, g.hospital, g.room].join('/'))).size !==
      groups.length
    )
      throw Error('Duplicate cohort')
    return groups
  } catch (err) {
    if (err.code !== 'ENOENT')
      console.warn('Invalid cost model or cohort file. Observed cost estimates disabled.')
    return []
  }
}
export const groups = load()

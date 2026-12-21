import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { localDir } from '../../../base/server/config.js'
import { fit } from './observed.js'

const monthPattern = /^20\d{2}-(0[1-9]|1[0-2])$/
export function prepareBills(csv, cutoff) {
  const current = new Date().toISOString().slice(0, 7)
  if (!monthPattern.test(cutoff) || cutoff > current)
    throw Error('Specify the first validation month as YYYY-MM')
  const [header, ...lines] = csv
    .replace(/^\uFEFF/, '')
    .trimEnd()
    .split(/\r?\n/)
  if (header !== 'month,city,procedureId,hospital,room,amount' || !lines.length)
    throw Error('Expected the six documented columns and de-identified billing rows')
  const groups = new Map()
  for (const [index, line] of lines.entries()) {
    const fields = line.split(',')
    const [month, city, procedureId, hospital, room, amount] = fields
    if (
      fields.length !== 6 ||
      !monthPattern.test(month) ||
      month > current ||
      !/^\d{1,9}$/.test(amount)
    )
      throw Error('Invalid billing row ' + (index + 2))
    const key = JSON.stringify([city, procedureId, hospital, room])
    if (!groups.has(key))
      groups.set(key, {
        city,
        procedureId,
        hospital,
        room,
        source: 'Imported billing history • validation from ' + cutoff,
        training: [],
        validation: [],
      })
    groups.get(key)[month < cutoff ? 'training' : 'validation'].push(Number(amount))
  }
  return [...groups.values()].map((group) => fit(group))
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [file, cutoff, mode] = process.argv.slice(2)
  if (!file || !['--check', '--install'].includes(mode))
    throw Error('Use npm run bills -- <file> <YYYY-MM> --check or --install')
  const summaries = prepareBills(readFileSync(file, 'utf8'), cutoff)
  console.table(
    summaries.map(({ procedureId, hospital, room, n, test, error, coverage }) => ({
      procedureId,
      hospital,
      room,
      n,
      test,
      maeINR: error,
      coveragePct: coverage,
    })),
  )
  if (mode === '--install') {
    mkdirSync(localDir, { recursive: true, mode: 0o700 })
    writeFileSync(join(localDir, 'cost-model.json'), JSON.stringify(summaries), {
      flag: 'wx',
      mode: 0o600,
    })
    console.log('Saved group statistics only. Restart the server to load them.')
  }
}

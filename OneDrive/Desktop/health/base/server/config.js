import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import { randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
export const root = fileURLToPath(new URL('../../', import.meta.url))
if (process.env.NODE_ENV !== 'production') dotenv.config({ path: path.join(root, '.env') })
export const production = process.env.NODE_ENV === 'production'
if (production) {
  const env = process.env
  if (env.VERCEL === '1') {
    // Never load a developer machine's encrypted Gmail file on the host.
    env.SMTP_GMAIL_LOCAL = 'false'
    if (!env.APP_ORIGIN && env.VERCEL_ENV === 'production' && env.VERCEL_PROJECT_PRODUCTION_URL)
      env.APP_ORIGIN = 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL
  }
  if (!env.MONGO_URI && env.MONGODB_URI) env.MONGO_URI = env.MONGODB_URI
  const invalid = []
  if (!/^mongodb(\+srv)?:\/\/.+\/[\w-]+(?:\?|$)/.test(env.MONGO_URI || ''))
    invalid.push('MONGO_URI with database name')
  if (/\/care_navigator_dev(?:\?|$)/i.test(env.MONGO_URI || ''))
    invalid.push('Use a separate production database')
  if (
    !env.JWT_SECRET ||
    env.JWT_SECRET.length < 32 ||
    env.JWT_SECRET === env.REPORT_KEY ||
    new Set(env.JWT_SECRET).size < 10
  )
    invalid.push('JWT_SECRET')
  if (!/^[a-f0-9]{64}$/i.test(env.REPORT_KEY || '') || new Set(env.REPORT_KEY).size < 8)
    invalid.push('REPORT_KEY')
  if (
    !URL.canParse(env.APP_ORIGIN) ||
    !env.APP_ORIGIN.startsWith('https://') ||
    new URL(env.APP_ORIGIN).origin !== env.APP_ORIGIN
  )
    invalid.push('APP_ORIGIN')
  for (const key of ['SMTP_HOST', 'SMTP_FROM', 'SMTP_USER', 'SMTP_PASS'])
    if (!env[key]?.trim()) invalid.push(key)
  if (!['465', '587'].includes(env.SMTP_PORT || '587')) invalid.push('SMTP_PORT')
  for (const key of ['SMTP_PREVIEW', 'SMTP_GMAIL_LOCAL', 'VITE_USE_MOCKS'])
    if (env[key] && env[key] !== 'false') invalid.push(key)
  if (
    env.OSRM_ORIGIN &&
    (!URL.canParse(env.OSRM_ORIGIN) ||
      !env.OSRM_ORIGIN.startsWith('https://') ||
      new URL(env.OSRM_ORIGIN).origin !== env.OSRM_ORIGIN)
  )
    invalid.push('OSRM_ORIGIN')
  if (invalid.length) throw new Error('Invalid production settings: ' + invalid.join(', '))
}
export const localDir = path.join(process.env.LOCALAPPDATA || homedir(), '.care-navigator')
function localSecret() {
  mkdirSync(localDir, { recursive: true })
  const file = path.join(localDir, 'jwt.key')
  try {
    writeFileSync(file, randomBytes(48).toString('hex'), { flag: 'wx', mode: 0o600 })
  } catch (err) {
    if (err.code !== 'EEXIST') throw err
  }
  return readFileSync(file, 'utf8')
}
export const secret = process.env.JWT_SECRET || localSecret()

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { localDir } from './config.js'
function loadKey() {
  if (process.env.REPORT_KEY) {
    if (!/^[a-f0-9]{64}$/i.test(process.env.REPORT_KEY))
      throw Error('REPORT_KEY must contain 64 hexadecimal characters')
    return Buffer.from(process.env.REPORT_KEY, 'hex')
  }
  if (process.env.NODE_ENV === 'production') throw Error('Configure REPORT_KEY before deployment')
  mkdirSync(localDir, { recursive: true, mode: 0o700 })
  const file = join(localDir, 'reports.key')
  try {
    writeFileSync(file, randomBytes(32), { flag: 'wx', mode: 0o600 })
  } catch (e) {
    if (e.code !== 'EEXIST') throw e
  }
  return readFileSync(file)
}
const key = loadKey()
if (key.length !== 32)
  throw Error('Invalid local report key. Restore the original reports.key before startup.')
export function seal(data, context) {
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, nonce)
  cipher.setAAD(Buffer.from(context))
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(data), 'utf8'), cipher.final()])
  return Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]).toString('base64')
}
export function unseal(data, context) {
  const bytes = Buffer.from(data, 'base64')
  const cipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12))
  cipher.setAAD(Buffer.from(context))
  cipher.setAuthTag(bytes.subarray(12, 28))
  return JSON.parse(
    Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8'),
  )
}

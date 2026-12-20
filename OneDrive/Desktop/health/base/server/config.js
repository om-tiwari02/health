import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import { randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
export const root = fileURLToPath(new URL('../../', import.meta.url))
dotenv.config({ path: path.join(root, '.env') })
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

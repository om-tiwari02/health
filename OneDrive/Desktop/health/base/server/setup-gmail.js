import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { root } from './config.js'
import { gmailFile, gmailContext, smtpTransport } from './smtp.js'
import { seal } from './vault.js'

async function promptPassword() {
  const input = process.stdin
  if (!input.isTTY) throw Error('Use an interactive terminal')
  input.setRawMode(true)
  input.setEncoding('utf8')
  process.stdout.write('Gmail app password (hidden) > ')
  let value = ''
  try {
    for await (const chunk of input.iterator({ destroyOnReturn: false })) {
      for (const c of chunk) {
        if (c === '\x03') throw Error('Cancelled')
        if (c === '\r' || c === '\n') return value.replace(/\s/g, '')
        if (c === '\b' || c === '\x7f') value = value.slice(0, -1)
        else value += c
      }
    }
    throw Error('No input')
  } finally {
    input.setRawMode(false)
    input.pause()
    process.stdout.write('\n')
  }
}

const user = (process.argv[2] || process.env.SMTP_USER || '').trim().toLowerCase()
if (!/^[a-z0-9._+-]+@gmail\.com$/.test(user))
  throw Error('Use npm run setup:gmail -- your-address@gmail.com')
const settings = {
  SMTP_PREVIEW: 'false',
  SMTP_HOST: 'smtp.gmail.com',
  SMTP_PORT: '465',
  SMTP_USER: user,
  SMTP_FROM: 'Health <' + user + '>',
  SMTP_PASS: '',
  SMTP_GMAIL_LOCAL: 'true',
}
const password = await promptPassword()
if (!/^[a-zA-Z0-9]{16}$/.test(password)) throw Error('Expected a 16-character app password')
try {
  const transport = await smtpTransport({ ...settings, SMTP_PASS: password })
  await transport.verify()
} catch (error) {
  console.error('Gmail verification failed', error.code, error.responseCode || '')
  process.exit(1)
}
const path = join(root, '.env')
const previous = await readFile(path, 'utf8').catch((error) => {
  if (error.code === 'ENOENT') return ''
  throw error
})
const lines = previous
  .split(/\r?\n/)
  .filter((line) => !Object.hasOwn(settings, line.split('=')[0].trim()))
await writeFile(gmailFile, seal(password, gmailContext(user)), { mode: 0o600 })
await writeFile(
  path,
  lines.join('\n').trimEnd() +
    '\n' +
    Object.entries(settings)
      .map(([key, value]) => key + '=' + value)
      .join('\n') +
    '\n',
  { mode: 0o600 },
)
console.log('Gmail SMTP verified. Restart the server to enable inbox delivery. No email was sent.')

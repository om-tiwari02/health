import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import nodemailer from 'nodemailer'
import { localDir } from './config.js'

export const gmailFile = join(localDir, 'gmail.enc')
export const gmailContext = (user) => 'smtp.gmail.com:' + user

export async function smtpTransport(env = process.env) {
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PORT: port = '587' } = env
  let pass = env.SMTP_PASS
  if (!pass && env.SMTP_GMAIL_LOCAL === 'true' && host === 'smtp.gmail.com' && user) {
    const { unseal } = await import('./vault.js')
    pass = unseal(await readFile(gmailFile, 'utf8'), gmailContext(user))
  }
  if (!host || !user || !pass || ![465, 587].includes(+port))
    throw Error('Incomplete SMTP configuration')
  return nodemailer.createTransport({
    host,
    port: +port,
    secure: +port === 465,
    requireTLS: true,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  })
}

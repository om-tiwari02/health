import { randomInt, createHmac } from 'node:crypto'
import { mkdir, writeFile, readFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import mongoose from 'mongoose'
import nodemailer from 'nodemailer'
import { rateLimit } from 'express-rate-limit'
import { localDir, secret } from './config.js'
import { User } from './models.js'
import { smtpTransport } from './smtp.js'
import { fail } from './http.js'
const Challenge = mongoose.model(
  'LoginCode',
  new mongoose.Schema({
    email: { type: String, unique: true },
    digest: String,
    attempts: Number,
    sent: Date,
    expires: { type: Date, expires: 0 },
  }),
  'login_codes',
)
const digest = (email, code, purpose = 'login') =>
  createHmac('sha256', secret)
    .update(purpose + ':' + email + ':' + code)
    .digest('hex')
export const limit = rateLimit({
  windowMs: 600000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: { code: 'SLOW_DOWN', message: 'Too many requests. Try again later.' },
  },
})
function address(value) {
  if (
    typeof value !== 'string' ||
    value.length > 254 ||
    !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(value.trim())
  )
    throw fail(400, 'EMAIL', 'Enter a valid email')
  return value.trim().toLowerCase()
}
export async function requestCode(input, purpose) {
  if (!['signup', 'password-reset'].includes(purpose))
    throw fail(400, 'INVALID_PURPOSE', 'Unsupported email code purpose')
  const email = address(input?.email)
  const { SMTP_HOST: host, SMTP_FROM: from } = process.env
  const preview =
    !host && process.env.SMTP_PREVIEW === 'true' && process.env.NODE_ENV !== 'production'
  const transport = preview ? null : await smtpTransport().catch(() => null)
  if (!preview && (!transport || !from))
    throw fail(
      409,
      'MAIL_SETUP',
      'Email verification is unavailable. Check the email server settings.',
    )
  if (!preview && email.endsWith('.test'))
    throw fail(400, 'DEMO_EMAIL', 'Use a real email address to receive a verification code.')
  const result = { preview }
  const exists = Boolean(await User.exists({ email }))
  if ((purpose === 'signup' && exists) || (purpose === 'password-reset' && !exists)) return result
  const code = String(randomInt(100000, 1000000))
  const mail = {
    to: email,
    from: preview ? 'demo@carenav.test' : from,
    subject:
      purpose === 'signup' ? 'CareNav account verification code' : 'CareNav password reset code',
    text:
      'Your CareNav ' +
      (purpose === 'signup' ? 'account verification' : 'password reset') +
      ' code is ' +
      code +
      '. It expires in 5 minutes. Do not share it.',
  }
  await Challenge.init()
  const hash = digest(email, code, purpose)
  try {
    await Challenge.findOneAndUpdate(
      { email, sent: { $lte: new Date(Date.now() - 60000) } },
      {
        $set: {
          digest: hash,
          attempts: 0,
          sent: new Date(),
          expires: new Date(Date.now() + 300000),
        },
      },
      { upsert: true },
    )
  } catch (err) {
    if (err.code === 11000) return result
    throw err
  }
  try {
    if (preview) {
      const dir = join(localDir, 'mail')
      await mkdir(dir, { recursive: true, mode: 0o700 })
      const msg = await nodemailer
        .createTransport({ streamTransport: true, buffer: true })
        .sendMail(mail)
      await writeFile(join(dir, 'latest.eml'), msg.message, { mode: 0o600 })
    } else {
      await transport.sendMail(mail)
    }
  } catch {
    await Challenge.deleteOne({ email, digest: hash })
    throw fail(
      409,
      'MAIL_FAILED',
      'Email delivery failed. Check the email server settings and retry.',
    )
  }
  return result
}
export async function verifyCode(input, purpose) {
  if (!['signup', 'password-reset'].includes(purpose))
    throw fail(400, 'INVALID_PURPOSE', 'Unsupported email code purpose')
  const email = address(input?.email)
  const invalid = () => fail(401, 'INVALID_CODE', 'Invalid or expired code')
  if (typeof input.code !== 'string' || !/^\d{6}$/.test(input.code)) throw invalid()
  const filter = { email, expires: { $gt: new Date() }, attempts: { $lt: 5 } }
  const valid = await Challenge.findOneAndDelete({
    ...filter,
    digest: digest(email, input.code, purpose),
  })
  if (!valid) {
    await Challenge.updateOne(filter, { $inc: { attempts: 1 } })
    throw invalid()
  }
  if (purpose === 'signup') return email
  const user = await User.findOne({ email })
  if (!user) throw invalid()
  return user
}
export async function clearLogin(email) {
  await Challenge.deleteMany({ email })
  if (process.env.NODE_ENV === 'production') return
  const file = join(localDir, 'mail', 'latest.eml')
  try {
    const msg = await readFile(file, 'utf8')
    if (msg.split(/\r?\n/).some((line) => line.toLowerCase() === 'to: ' + email)) await unlink(file)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

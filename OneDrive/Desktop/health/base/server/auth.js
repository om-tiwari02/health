import { Router } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { isInternal } from './internalFetch.js'
import { production, secret } from './config.js'
import { User, Profile } from './models.js'
import { asyncHandler, fail, ok } from './http.js'
export const requireAuth = asyncHandler(async (req, res, next) => {
  const token =
    production && !isInternal(req)
      ? req.get('cookie')?.match(/(?:^|;\s*)__Host-care=([^;]+)/)?.[1]
      : req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1]
  let claims
  try {
    claims = jwt.verify(token, secret, { algorithms: ['HS256'] })
  } catch {
    throw fail(401, 'UNAUTHORIZED', 'Please sign in again')
  }
  req.user = await User.findById(claims.sub)
  if (production) {
    if (claims.version !== req.user?.sessionVersion)
      throw fail(401, 'UNAUTHORIZED', 'Please sign in again')
    req.headers.authorization = 'Bearer ' + token
  }
  if (!req.user) throw fail(401, 'UNAUTHORIZED', 'Please sign in again')
  next()
})
export const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user?.role) ? next() : next(fail(403, 'FORBIDDEN', 'Not allowed'))
const cookie = { secure: true, httpOnly: true, sameSite: 'strict', path: '/' }
function session(res, user) {
  const token = jwt.sign({ sub: user.id, version: user.sessionVersion }, secret, {
    expiresIn: '8h',
  })
  if (production) res.cookie('__Host-care', token, { ...cookie, maxAge: 28800000 })
  return {
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    ...(!production && { token }),
  }
}
import { limit, requestCode, verifyCode } from './otp.js'
const router = Router()
router.post(
  '/logout',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (production) {
      await User.updateOne({ _id: req.user.id }, { $inc: { sessionVersion: 1 } })
      res.clearCookie('__Host-care', cookie)
    }
    ok(res, { signedOut: true })
  }),
)
router.post(
  '/register/code',
  limit,
  asyncHandler(async (req, res) => ok(res, await requestCode(req.body, 'signup'))),
)
router.post(
  '/password/reset/code',
  limit,
  asyncHandler(async (req, res) => ok(res, await requestCode(req.body, 'password-reset'))),
)
function credentials(body = {}) {
  const { email, password } = body
  if (
    typeof email !== 'string' ||
    !/^\S+@\S+\.\S+$/.test(email.trim()) ||
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  )
    throw fail(400, 'INVALID_INPUT', 'Enter a valid email and a password of 8–72 bytes')
  return { email: email.trim().toLowerCase(), password }
}
router.post(
  '/register',
  limit,
  asyncHandler(async (req, res) => {
    const { email, password } = credentials(req.body)
    const name = req.body.name
    if (typeof name !== 'string' || !name.trim() || name.length > 100)
      throw fail(400, 'NAME_REQUIRED', 'Enter your name')
    if (await User.exists({ email }))
      throw fail(409, 'EMAIL_EXISTS', 'This email is already registered')
    await verifyCode(req.body, 'signup')
    const user = await User.create({
      emailVerified: true,
      email,
      name,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'patient',
    })
    await Profile.create({ userId: user.id })
    ok(res.status(201), session(res, user))
  }),
)
router.post(
  '/login',
  limit,
  asyncHandler(async (req, res) => {
    const { email, password } = credentials(req.body)
    const user = await User.findOne({ email }).select('+passwordHash')
    if (!user || !(await bcrypt.compare(password, user.passwordHash)))
      throw fail(401, 'LOGIN_FAILED', 'Incorrect email or password')
    const portal = req.body.portal
    if (
      portal !== undefined &&
      (!['patient', 'hospital_admin'].includes(portal) ||
        (user.role !== portal && user.role !== 'platform_admin'))
    )
      throw fail(401, 'LOGIN_FAILED', 'Incorrect email or password')
    ok(res, session(res, user))
  }),
)
router.post(
  '/password/reset',
  limit,
  asyncHandler(async (req, res) => {
    const { email, password } = credentials(req.body)
    const user = await verifyCode({ email, code: req.body.code }, 'password-reset')
    await User.updateOne(
      { _id: user.id },
      {
        $set: { emailVerified: true, passwordHash: await bcrypt.hash(password, 12) },
        $inc: { sessionVersion: 1 },
      },
    )
    ok(res, { reset: true })
  }),
)
router.get('/me', requireAuth, (req, res) =>
  ok(res, { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role }),
)
export default router

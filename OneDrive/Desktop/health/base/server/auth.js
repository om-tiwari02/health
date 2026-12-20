import { Router } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { secret } from './config.js'
import { User, Profile } from './models.js'
import { asyncHandler, fail, ok } from './http.js'
export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1]
  let id
  try {
    id = jwt.verify(token, secret, { algorithms: ['HS256'] }).sub
  } catch {
    throw fail(401, 'UNAUTHORIZED', 'Please sign in again')
  }
  req.user = await User.findById(id)
  if (!req.user) throw fail(401, 'UNAUTHORIZED', 'Please sign in again')
  next()
})
export const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user?.role) ? next() : next(fail(403, 'FORBIDDEN', 'Not allowed'))
function session(user) {
  return {
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    token: jwt.sign({ sub: user.id }, secret, { expiresIn: '8h' }),
  }
}
const router = Router()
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
  asyncHandler(async (req, res) => {
    const { email, password } = credentials(req.body)
    const name = req.body.name
    if (typeof name !== 'string' || !name.trim() || name.length > 100)
      throw fail(400, 'NAME_REQUIRED', 'Enter your name')
    const user = await User.create({
      email,
      name,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'patient',
    })
    await Profile.create({ userId: user.id })
    ok(res.status(201), session(user))
  }),
)
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = credentials(req.body)
    const user = await User.findOne({ email }).select('+passwordHash')
    if (!user || !(await bcrypt.compare(password, user.passwordHash)))
      throw fail(401, 'LOGIN_FAILED', 'Incorrect email or password')
    ok(res, session(user))
  }),
)
router.get('/me', requireAuth, (req, res) =>
  ok(res, { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role }),
)
export default router

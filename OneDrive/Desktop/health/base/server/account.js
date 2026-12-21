import { Router } from 'express'
import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { requireAuth, requireRole } from './auth.js'
import { Profile, User } from './models.js'
import { amount, check, string, route } from './records.js'
import { internalFetch } from './internalFetch.js'
import { clearLogin, limit } from './otp.js'
const router = Router()
const patient = requireRole('patient')
router.use(requireAuth, patient)
router.get(
  '/profile',
  patient,
  route(
    async (req) =>
      (await Profile.findOne({ userId: req.user.id }, 'age city allergies consentGiven -_id')) || {
        consentGiven: false,
        allergies: [],
      },
  ),
)
router.patch(
  '/profile',
  patient,
  route(async (req, b) => {
    if (b.consentGiven === false) {
      await Profile.deleteOne({ userId: req.user.id })
      return { deleted: true }
    }
    check(b.consentGiven === true, 'Consent is required')
    const age = amount(b.age, 0, 125)
    check(Number.isInteger(age))
    return Profile.findOneAndUpdate(
      { userId: req.user.id },
      {
        age,
        city: string(b.city),
        consentGiven: true,
        allergies: b.allergies?.trim()
          ? string(b.allergies, 500)
              .split(',')
              .map((s) => s.trim())
          : [],
      },
      { upsert: true, returnDocument: 'after' },
    )
  }),
)
router.delete(
  '/profile',
  patient,
  route(async (req) => {
    await Profile.deleteOne({ userId: req.user.id })
    return { deleted: true }
  }),
)

router.delete(
  '/',
  limit,
  route(async (req, b) => {
    const user = await User.findById(req.user.id).select('+passwordHash')
    check(
      b.confirm === true &&
        typeof b.password === 'string' &&
        (await bcrypt.compare(b.password, user.passwordHash)),
      'Confirm deletion with your current password',
    )
    const modules = req.app.locals.modules
    const collections = await mongoose.connection.db
      .listCollections({}, { nameOnly: true })
      .toArray()
    const personal = {
      intake: ['cases', 'reports', 'chats'],
      cost: ['estimates', 'audits'],
      care: ['bookings', 'reminders', 'plans'],
    }
    for (const [name, suffixes] of Object.entries(personal)) {
      if (modules.has(name)) continue
      for (const suffix of suffixes) {
        const collection = name + '_' + suffix
        if (
          collections.some((x) => x.name === collection) &&
          (await mongoose.connection.db
            .collection(collection)
            .findOne({ $or: [{ owner: user.id }, { userId: user.id }] }))
        )
          throw new Error('Restore missing service before deletion')
      }
    }
    for (const name of Object.keys(personal))
      if (modules.has(name)) await internalFetch(req, name + '/me', { method: 'DELETE' })
    await clearLogin(user.email)
    await Profile.deleteOne({ userId: user.id })
    await User.deleteOne({ _id: user.id })
    return { deleted: true }
  }),
)
export default router

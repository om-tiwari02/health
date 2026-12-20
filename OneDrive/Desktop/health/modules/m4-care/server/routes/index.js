import { Router } from 'express'
import { requireAuth, requireRole } from '../../../../base/server/auth.js'
import { ok } from '../../../../base/server/http.js'
import { responses } from '../../mocks/responses.js'
const router = Router()
router.use(requireAuth)
// TODO(M4): List owned plans.
router.get('/plans', requireRole('patient'), (req, res) =>
  ok(res, responses.plans({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Create a plan for the case.
router.post('/plans', requireRole('patient'), (req, res) =>
  ok(res, responses.create({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Load patient timeline.
router.get('/plans/:id', requireRole('patient'), (req, res) =>
  ok(res, responses.plan({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Persist authorized step updates.
router.patch('/plans/:id/steps/:stepId', requireRole('patient'), (req, res) =>
  ok(res, responses.step({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Fetch available packages.
router.get('/slots', requireRole('patient', 'hospital_admin'), (req, res) =>
  ok(res, responses.slots({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Validate hospital scope and save slot.
router.post('/slots', requireRole('hospital_admin'), (req, res) =>
  ok(res, responses.addSlot({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Reserve an open slot atomically.
router.post('/bookings', requireRole('patient'), (req, res) =>
  ok(res, responses.book({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Fetch price lock for patient.
router.get('/bookings/:id', requireRole('patient'), (req, res) =>
  ok(res, responses.booking({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): List hospital bookings.
router.get('/bookings', requireRole('hospital_admin'), (req, res) =>
  ok(res, responses.bookings({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Load patient reminders.
router.get('/reminders', requireRole('patient'), (req, res) =>
  ok(res, responses.reminders({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Schedule a reminder.
router.post('/reminders', requireRole('patient'), (req, res) =>
  ok(res, responses.remind({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Read consent preferences.
router.get('/profile', requireRole('patient'), (req, res) =>
  ok(res, responses.profile({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Persist consented profile.
router.patch('/profile', requireRole('patient'), (req, res) =>
  ok(res, responses.save({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Process data deletion request.
router.delete('/profile', requireRole('patient'), (req, res) =>
  ok(res, responses.remove({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Load facility rates.
router.get('/rates', requireRole('hospital_admin'), (req, res) =>
  ok(res, responses.rates({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M4): Validate and store rate changes.
router.patch('/rates', requireRole('hospital_admin'), (req, res) =>
  ok(res, responses.rate({ ...req.query, ...req.body, ...req.params })),
)
export default router

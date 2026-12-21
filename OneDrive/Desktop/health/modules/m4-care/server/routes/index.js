import { production } from '../../../../base/server/config.js'
import { Router } from 'express'
import { requireAuth, requireRole } from '../../../../base/server/auth.js'
import { Procedure, Facility } from '../../../../base/server/models.js'
import { fail } from '../../../../base/server/http.js'
import {
  amount,
  check,
  date,
  found,
  id,
  publicFields,
  route,
  string,
  today,
} from '../../../../base/server/records.js'
import { internalFetch, internalOnly, patientCase } from '../../../../base/server/internalFetch.js'
import sampleCase from '../../mocks/patientCase.json' with { type: 'json' }
import sampleEstimate from '../../mocks/estimate.json' with { type: 'json' }
import { canDiscussTiming } from '../../../../base/shared/safety.js'
import Slot from '../models/CareSlots.js'
import Booking from '../models/CareBookings.js'
import Plan from '../models/CarePlans.js'
import Reminder from '../models/CareReminders.js'
import Rate from '../models/CareRateCards.js'
import samples from '../../mocks/slots.json' with { type: 'json' }
import defaults from '../../mocks/rates.json' with { type: 'json' }
const router = Router()
const patient = requireRole('patient')
const admin = requireRole('hospital_admin')
router.use(requireAuth)
function facility(req) {
  const value =
    req.user.facilityId || (!production && req.user.email === 'hospital@carenav.test' ? 'F1' : null)
  if (!value) throw fail(403, 'NO_FACILITY', 'No hospital assigned')
  return value
}
const caseFor = (req, caseId) => patientCase(req, caseId, sampleCase)
async function makePlan(req, caseId, procedureId, facilityId, price, bookingId) {
  const procedure = found(await Procedure.findOne({ procedureId }))
  const hospital = facilityId ? found(await Facility.findOne({ facilityId })) : null
  return Plan.create({
    owner: req.user.id,
    caseId,
    planId: id('PL'),
    bookingId,
    name: procedure.name,
    facility: hospital?.name || 'Hospital undecided',
    estimate: price,
    actual: 0,
    steps: ['Consultation', 'Tests and preparation', 'Procedure', 'Medicines', 'Follow-up'].map(
      (title, i) => ({
        id: String(i + 1),
        title,
        status: 'Pending',
        spent: 0,
      }),
    ),
  })
}
router.get(
  '/plans',
  patient,
  route((req) => Plan.find({ owner: req.user.id }, publicFields).sort({ createdAt: -1 })),
)
router.post(
  '/plans',
  patient,
  route(async (req, b) => {
    const c = await caseFor(req, b.caseId)
    const e = b.estimateId
      ? await internalFetch(req, 'cost/estimate/' + encodeURIComponent(string(b.estimateId)), {
          fallback: sampleEstimate,
        })
      : null
    if (e?.caseId && !c) await caseFor(req, e.caseId)
    if (e && c) check(e.caseId === c.caseId)
    return makePlan(
      req,
      c?.caseId || e?.caseId || '',
      e?.procedureId || c?.procedureId || string(b.procedureId),
      b.facilityId ? string(b.facilityId) : e?.facilityId,
      e?.high || amount(b.estimate ?? 0, 0),
    )
  }),
)
router.get(
  '/plans/:id',
  patient,
  route(async (req) =>
    found(await Plan.findOne({ owner: req.user.id, planId: req.params.id }, publicFields)),
  ),
)
router.patch(
  '/plans/:id/steps/:stepId',
  patient,
  route(async (req, b) => {
    check(['Completed', 'Pending'].includes(b.status))
    const filter = { owner: req.user.id, planId: req.params.id, 'steps.id': req.params.stepId }
    const update = { 'steps.$.status': b.status }
    if (b.spent !== undefined) update['steps.$.spent'] = amount(b.spent, 0)
    found(await Plan.findOneAndUpdate(filter, { $set: update }))
    return Plan.findOneAndUpdate(filter, [{ $set: { actual: { $sum: '$steps.spent' } } }], {
      updatePipeline: true,
      returnDocument: 'after',
      projection: publicFields,
    })
  }),
)
let initialized
async function ensureSlots() {
  await Slot.init()
  if (production) {
    if (await Slot.exists({ facilityId: /^F\d+$/ }))
      throw fail(503, 'DEMO_DB', 'Use a separate production database')
    return
  }
  // Add the synthetic discount only to old seeded slots, never to admin inventory.
  await Slot.bulkWrite([
    ...samples.map((s) => ({
      updateOne: {
        filter: {
          slotId: s.slotId,
          packagePrice: s.packagePrice,
          status: 'open',
          floorPrice: { $exists: false },
        },
        update: { $set: { floorPrice: Math.round(s.packagePrice * 0.9) } },
        timestamps: false,
      },
    })),
    ...samples.map((s, i) => ({
      updateOne: {
        filter: { slotId: s.slotId },
        update: {
          $setOnInsert: {
            ...s,
            floorPrice: Math.round(s.packagePrice * 0.9),
            date: new Date(Date.now() + 19800000 + (7 + (i % 7)) * 86400000)
              .toISOString()
              .slice(0, 10),
          },
        },
        upsert: true,
        timestamps: false,
      },
    })),
  ])
}
export async function initialize() {
  if (Slot.db.readyState === 1) await ready()
}
async function ready() {
  initialized ??= ensureSlots().catch((err) => {
    initialized = null
    throw err
  })
  return initialized
}
// The hospital preauthorizes a price range. Match at its lowest allowed
// rate for every case so the accepted price reveals nothing about budget.
async function offers(req, q) {
  await ready()
  const c = await caseFor(req, q.caseId)
  const where = { status: 'open', date: { $gte: today() } }
  if (c || q.procedureId) where.procedureId = c?.procedureId || string(q.procedureId)
  if (production)
    where.facilityId = { $in: await Facility.distinct('facilityId', { partner: true }) }
  const slots = await Slot.find(
    where,
    'slotId facilityId procedureId date packagePrice floorPrice status inclusions exclusions -_id',
  )
    .sort({ date: 1, packagePrice: 1 })
    .lean()
  const first = slots[0]?.date
  const eligible = canDiscussTiming(c)
  const flexible = eligible && q.confirmTiming === 'yes'
  const windowEnd = first ? Date.parse(first) + 14 * 86400000 : 0
  const result = slots
    .filter((s) => !c || s.date === first || (flexible && Date.parse(s.date) <= windowEnd))
    .filter((s) => !q.facilityId || s.facilityId === q.facilityId)
    .map(({ floorPrice, ...s }) => {
      const price = c ? (floorPrice ?? s.packagePrice) : s.packagePrice
      return {
        ...s,
        postedPrice: s.packagePrice,
        packagePrice: price,
        gap: c ? Math.max(0, price - c.budget) : null,
        later: Boolean(c && s.date !== first),
      }
    })
  if (flexible) {
    const earliest = result.filter((s) => !s.later).map((s) => s.packagePrice)
    if (earliest.length)
      for (const s of result) if (s.later) s.difference = Math.min(...earliest) - s.packagePrice
  }
  if (c) result.sort((a, b) => a.packagePrice - b.packagePrice || a.date.localeCompare(b.date))
  return { offers: result, eligible, flexible, first, matched: Boolean(c) }
}
router.get(
  '/offers',
  patient,
  route((req, b, q) => offers(req, q)),
)
router.get(
  '/slots',
  requireRole('patient', 'hospital_admin'),
  route(async (req, b, q) => {
    await ready()
    if (req.user.role === 'patient' && q.caseId) {
      const listing = await offers(req, q)
      return listing.offers.map((s) => ({
        slotId: s.slotId,
        facilityId: s.facilityId,
        procedureId: s.procedureId,
        date: s.date,
        packagePrice: s.packagePrice,
        inclusions: s.inclusions,
        exclusions: s.exclusions,
        status: s.status,
      }))
    }
    const where =
      req.user.role === 'hospital_admin'
        ? { facilityId: facility(req) }
        : { status: 'open', date: { $gte: today() } }
    if (q.facilityId && req.user.role === 'patient') where.facilityId = string(q.facilityId)
    if (q.procedureId) where.procedureId = string(q.procedureId)
    if (req.user.role === 'patient') {
      const listing = await offers(req, q)
      return listing.offers
    }
    return Slot.find(where, publicFields).sort({ date: 1 })
  }),
)
router.post(
  '/slots',
  admin,
  route(async (req, b) => {
    const facilityId = facility(req),
      procedureId = string(b.procedureId)
    const procedure = found(await Procedure.findOne({ procedureId }))
    check(date(b.date) >= today(), 'Choose today or a future date')
    const packagePrice = amount(b.packagePrice)
    const floorPrice =
      b.floorPrice !== undefined && b.floorPrice !== ''
        ? amount(b.floorPrice, 1, packagePrice)
        : packagePrice
    const hospital = found(await Facility.findOne({ facilityId }))
    check(
      hospital.specialties.includes(procedure.specialty),
      'Choose a specialty offered by your facility',
    )
    const rates = await prices(facilityId)
    if (rates[procedure.name])
      check(packagePrice <= rates[procedure.name], 'Package price exceeds the rate card')
    const items = (value, fallback) =>
      value
        ? string(value, 300)
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean)
        : fallback
    const created = await Slot.create({
      slotId: id('S'),
      facilityId,
      procedureId,
      date: b.date,
      packagePrice,
      floorPrice,
      status: 'open',
      inclusions: items(b.inclusions, [procedure.name]),
      exclusions: items(b.exclusions, ['Additional services']),
    })
    return Slot.findById(created._id, publicFields)
  }),
)
router.patch(
  '/slots/:id',
  admin,
  route(async (req, b) => {
    check(['open', 'closed'].includes(b.status))
    return found(
      await Slot.findOneAndUpdate(
        {
          facilityId: facility(req),
          slotId: req.params.id,
          status: { $in: ['open', 'closed'] },
          date: { $gte: today() },
        },
        { status: b.status },
        { returnDocument: 'after', projection: publicFields },
      ),
    )
  }),
)
router.patch(
  '/bookings/:id/bill',
  admin,
  route(async (req, b) => {
    const update = { billAmount: amount(b.billAmount) }
    return found(
      await Booking.findOneAndUpdate(
        {
          facilityId: facility(req),
          bookingId: req.params.id,
          status: { $in: ['Confirmed', 'Completed'] },
        },
        update,
        { returnDocument: 'after', projection: 'bookingId billAmount -_id' },
      ),
    )
  }),
)
router.post(
  '/bookings',
  patient,
  route(async (req, b) => {
    check(b.accepted === true && b.caseId, 'Select a case and accept the package terms')
    check(req.app.locals.modules.has('intake'), 'Use standalone mock mode to book without intake')
    const listing = await offers(req, { caseId: b.caseId, confirmTiming: b.confirmTiming })
    const offer = listing.offers.find((s) => s.slotId === string(b.slotId))
    if (!offer || offer.packagePrice !== b.acceptedPrice)
      throw fail(
        409,
        'UNAVAILABLE',
        'Offer unavailable or price changed. Refresh and review the terms.',
      )
    const filter = {
      slotId: offer.slotId,
      status: 'open',
      date: offer.date,
      procedureId: offer.procedureId,
      packagePrice: offer.postedPrice,
    }
    const reserve = async () => {
      const slot = await Slot.findOneAndUpdate(
        filter,
        { $set: { status: 'booked' } },
        { returnDocument: 'after' },
      )
      if (!slot)
        throw fail(
          409,
          'UNAVAILABLE',
          'This slot is unavailable for this procedure. Refresh and choose another slot.',
        )
      const bookingId = id('B'),
        caseId = b.caseId
      let plan
      try {
        plan = await makePlan(
          req,
          caseId,
          slot.procedureId,
          slot.facilityId,
          offer.packagePrice,
          bookingId,
        )
        const terms = {
          slotId: slot.slotId,
          facilityId: slot.facilityId,
          facility: plan.facility,
          procedure: plan.name,
          procedureId: slot.procedureId,
          date: slot.date,
          inclusions: slot.inclusions,
          exclusions: slot.exclusions,
          packagePrice: offer.packagePrice,
          postedPrice: offer.postedPrice,
        }
        await Booking.create({
          acceptedAt: new Date(),
          terms,
          bookingId,
          caseId,
          slotId: slot.slotId,
          facilityId: slot.facilityId,
          owner: req.user.id,
          lockedPrice: offer.packagePrice,
          status: 'Confirmed',
          planId: plan.planId,
        })
      } catch (err) {
        if (production) throw err
        if (plan) await Plan.deleteOne({ _id: plan._id })
        await Slot.updateOne({ _id: slot._id }, { status: 'open' })
        throw err
      }
      return {
        bookingId,
        caseId,
        slotId: slot.slotId,
        lockedPrice: offer.packagePrice,
        status: 'Confirmed',
      }
    }
    return production ? Slot.db.transaction(reserve) : reserve()
  }),
)
router.patch(
  '/bookings/:id/complete',
  admin,
  route(async (req) =>
    found(
      await Booking.findOneAndUpdate(
        {
          bookingId: req.params.id,
          facilityId: facility(req),
          status: 'Confirmed',
          'terms.date': { $lte: today() },
        },
        { $set: { status: 'Completed', completedAt: new Date() } },
        { returnDocument: 'after', projection: 'bookingId status -_id' },
      ),
    ),
  ),
)
router.patch(
  '/bookings/:id/rating',
  patient,
  route(async (req, b) => {
    check(
      b.attended === true && Number.isInteger(b.rating) && b.rating >= 1 && b.rating <= 5,
      'Confirm attendance and select 1 to 5 stars',
    )
    return found(
      await Booking.findOneAndUpdate(
        {
          owner: req.user.id,
          bookingId: req.params.id,
          status: 'Completed',
          completedAt: { $exists: true },
          rating: { $exists: false },
        },
        { $set: { rating: b.rating } },
        { returnDocument: 'after', projection: 'bookingId rating -_id' },
      ),
    )
  }),
)
router.get(
  '/ratings',
  internalOnly,
  patient,
  route(() =>
    Booking.aggregate([
      {
        $match: {
          status: 'Completed',
          completedAt: { $exists: true },
          rating: { $gte: 1, $lte: 5 },
        },
      },
      { $group: { _id: { facility: '$facilityId', owner: '$owner' }, score: { $avg: '$rating' } } },
      { $group: { _id: '$_id.facility', rating: { $avg: '$score' }, count: { $sum: 1 } } },
      { $match: { count: { $gte: 3 } } },
      { $project: { _id: 0, facilityId: '$_id', rating: { $round: ['$rating', 1] }, count: 1 } },
    ]),
  ),
)
const fields = 'bookingId caseId slotId lockedPrice status -_id'
router.get(
  '/bookings/:id',
  patient,
  route(async (req) =>
    found(await Booking.findOne({ bookingId: req.params.id, owner: req.user.id }, fields)),
  ),
)
router.get(
  '/my-bookings',
  patient,
  route((req) => Booking.find({ owner: req.user.id }, fields).sort({ createdAt: -1 })),
)
router.get(
  '/booking-details/:id',
  patient,
  route(async (req) => {
    const booking = found(
      await Booking.findOne(
        { bookingId: req.params.id, owner: req.user.id },
        fields + ' planId acceptedAt terms billAmount rating',
      ),
    )
    return {
      booking,
      slot: booking.terms || found(await Slot.findOne({ slotId: booking.slotId }, publicFields)),
    }
  }),
)
router.get(
  '/bookings',
  admin,
  route((req) =>
    Booking.find(
      { facilityId: facility(req) },
      'bookingId slotId lockedPrice status billAmount -_id',
    ).sort({
      createdAt: -1,
    }),
  ),
)
router.get(
  '/reminders',
  patient,
  route((req) => Reminder.find({ owner: req.user.id }, publicFields).sort({ date: 1 })),
)
router.post(
  '/reminders',
  patient,
  route((req, b) =>
    Reminder.create({ owner: req.user.id, title: string(b.title, 180), date: date(b.date) }),
  ),
)
for (const method of ['get', 'patch', 'delete'])
  router[method](
    '/profile',
    patient,
    route((req, b) =>
      internalFetch(req, 'account/profile', {
        method: req.method,
        body: method === 'patch' ? b : undefined,
      }),
    ),
  )
router.delete(
  '/me',
  internalOnly,
  patient,
  route(async (req) => {
    const owner = req.user.id
    const slots = await Booking.distinct('slotId', { owner, status: 'Confirmed' })
    await Slot.updateMany(
      { slotId: { $in: slots }, date: { $gte: today() }, status: 'booked' },
      { $set: { status: 'open' } },
    )
    await Promise.all([Booking, Plan, Reminder].map((model) => model.deleteMany({ owner })))
    return { deleted: true }
  }),
)
async function prices(facilityId) {
  const doc = await Rate.findOne({ facilityId })
  return doc ? Object.fromEntries(doc.rates) : !production && facilityId === 'F1' ? defaults : {}
}
router.get(
  '/hospital',
  admin,
  route(async (req) => {
    const h = found(await Facility.findOne({ facilityId: facility(req) }))
    return { procedures: await Procedure.find({ specialty: { $in: h.specialties } }, publicFields) }
  }),
)
router.get(
  '/rates',
  admin,
  route((req) => prices(facility(req))),
)
router.get(
  '/partner-rates',
  internalOnly,
  patient,
  route(async () => {
    const facilities = await Facility.find({ partner: true }, 'facilityId name').lean()
    if (!facilities.length) return []
    const [procedures, cards] = await Promise.all([
      Procedure.find({}, 'procedureId name').lean(),
      Rate.find(
        { facilityId: { $in: facilities.map((f) => f.facilityId) } },
        'facilityId rates updatedAt',
      ).lean(),
    ])
    return cards.flatMap((card) =>
      procedures
        .filter((p) => card.rates[p.name] > 0)
        .map((p) => ({
          procedureId: p.procedureId,
          facilityId: card.facilityId,
          name: facilities.find((f) => f.facilityId === card.facilityId).name,
          price: card.rates[p.name],
          posted: card.updatedAt.toISOString(),
        })),
    )
  }),
)
router.get(
  '/catalog-rates/:id',
  patient,
  route((req) => prices(req.params.id)),
)
router.patch(
  '/rates',
  admin,
  route(async (req, b) => {
    const hospital = found(await Facility.findOne({ facilityId: facility(req) }))
    const procedures = await Procedure.distinct('name', {
        specialty: { $in: hospital.specialties },
      }),
      rates = {}
    for (const [key, v] of Object.entries(b)) {
      check(procedures.includes(key))
      if (v === '') continue
      rates[key] = amount(v)
    }
    check(Object.keys(rates).length > 0)
    await Rate.findOneAndUpdate({ facilityId: facility(req) }, { rates }, { upsert: true })
    return rates
  }),
)
export default router

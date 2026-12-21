import { Router } from 'express'
import { requireAuth, requireRole } from '../../../../base/server/auth.js'
import { Procedure, Facility } from '../../../../base/server/models.js'
import {
  check,
  amount,
  id,
  route,
  string,
  found,
  publicFields,
} from '../../../../base/server/records.js'
import { internalFetch, internalOnly, patientCase } from '../../../../base/server/internalFetch.js'
import sampleCase from '../../mocks/patientCase.json' with { type: 'json' }
import sampleBooking from '../../mocks/booking.json' with { type: 'json' }
import { groups } from '../observed.js'
import { byCode, referenceFor, schedules } from '../../schedules.js'
import Estimate from '../models/CostEstimates.js'
import Audit from '../models/CostAudits.js'
const router = Router()
router.use(requireAuth, requireRole('patient'))
import { predict, category, room } from '../pricing.js'
const ownEstimate = (req, estimateId) =>
  Estimate.findOne({ owner: req.user.id, estimateId }, publicFields)
const getCase = (req, caseId) => patientCase(req, caseId, sampleCase)
router.get(
  '/guides',
  internalOnly,
  route(() => schedules.filter((x) => x.guide)),
)
router.delete(
  '/me',
  internalOnly,
  route(async (req) => {
    await Promise.all([Estimate, Audit].map((model) => model.deleteMany({ owner: req.user.id })))
    return { deleted: true }
  }),
)
router.get(
  '/procedures',
  route(async (req, b, q) => ({
    cohorts: groups,
    partnerRates: await internalFetch(req, 'care/partner-rates', { fallback: [] }),
    procedures: await Procedure.find({}, publicFields),
    patientCase: await getCase(req, q.caseId),
    estimates: await Estimate.find({ owner: req.user.id }, publicFields).sort({ createdAt: -1 }),
    hospitalBill: q.bookingId
      ? (
          await internalFetch(
            req,
            'care/booking-details/' + encodeURIComponent(string(q.bookingId)),
            { fallback: { booking: sampleBooking } },
          )
        ).booking.billAmount
      : null,
    bookings: (await internalFetch(req, 'care/my-bookings', { fallback: [sampleBooking] })) || [],
  })),
)
router.post(
  '/estimate',
  route(async (req, b) => {
    const proc = found(await Procedure.findOne({ procedureId: string(b.procedureId) }))
    const c = await getCase(req, b.caseId)
    if (c) check(proc.procedureId === c.procedureId, 'Use the procedure selected in this case.')
    if (b.partnerId) {
      check(['bhopal', 'भोपाल'].includes(string(b.city).toLowerCase()), 'Bhopal rates only')
      const rates = await internalFetch(req, 'care/partner-rates', { fallback: [] })
      const rate = rates.find(
        (r) => r.facilityId === b.partnerId && r.procedureId === proc.procedureId,
      )
      check(
        rate && rate.posted === b.posted,
        'Rate changed. Refresh and review the hospital price.',
      )
      const low = rate.price,
        high = rate.price
      const source = rate.name + ' • hospital rate card • ' + rate.posted.slice(0, 10)
      const entry = {
        estimateId: id('E'),
        caseId: c?.caseId || '',
        procedureId: proc.procedureId,
        facilityId: rate.facilityId,
        low,
        high,
        confidence: 'low',
        lineItems: [{ low, high, source, label: proc.name }],
        additionalExpenses: [],
        label: 'Indicative estimate',
      }
      await Estimate.create({ ...entry, owner: req.user.id })
      return entry
    }
    if (b.rateCode) {
      const row = byCode(string(b.rateCode))
      check(
        row && row.procedureId === proc.procedureId,
        'Choose a matching procedure and rate code',
      )
      check(
        ['bhopal', 'भोपाल'].includes(string(b.city).toLowerCase()),
        'Published references are configured for Bhopal only',
      )
      const { low, high, label, source } = row
      const entry = {
        estimateId: id('E'),
        caseId: c?.caseId || '',
        procedureId: proc.procedureId,
        facilityId: '',
        low,
        high,
        confidence: 'low',
        lineItems: [{ low, high, label, source }],
        additionalExpenses: row.implant
          ? [
              {
                label: 'Implant listed separately • ' + row.source,
                low: row.implant,
                high: row.implant,
              },
            ]
          : [],
        label: 'Indicative estimate',
      }
      await Estimate.create({ ...entry, owner: req.user.id })
      return entry
    }
    check(
      process.env.NODE_ENV !== 'production' || b.observed === 'yes',
      'Select a published service or an available billing dataset',
    )
    const hospital = string(b.hospital),
      ward = string(b.room)
    check(Object.hasOwn(category, hospital) && Object.hasOwn(room, ward))
    if (b.observed === 'yes') {
      const g = found(
        groups.find(
          (x) =>
            x.procedureId === proc.procedureId &&
            x.hospital === hospital &&
            x.room === ward &&
            x.city === b.city,
        ),
      )
      const source =
        g.source +
        ' · Bhopal · P20–P80 · n=' +
        g.n +
        ' · holdout n=' +
        g.test +
        ' · coverage ' +
        g.coverage +
        '% · median MAE ₹' +
        g.error
      const entry = {
        estimateId: id('E'),
        caseId: c?.caseId || '',
        procedureId: proc.procedureId,
        facilityId: '',
        low: g.low,
        high: g.high,
        confidence: 'low',
        lineItems: [
          { low: g.low, high: g.high, label: proc.name + ' · ' + hospital + ' · ' + ward, source },
        ],
        additionalExpenses: [],
        label: 'Indicative estimate',
      }
      await Estimate.create({ ...entry, owner: req.user.id })
      return entry
    }
    const facility = await Facility.findOne({
      category: hospital,
      specialties: proc.specialty,
    }).sort({ facilityId: 1 })
    const rates = facility
      ? await internalFetch(req, 'care/catalog-rates/' + facility.facilityId, { fallback: null })
      : null
    const rate = rates?.[proc.name]
    const prediction = predict({
      city: string(b.city),
      hospital,
      ward,
      procedureId: proc.procedureId,
      rate,
    })
    const { low, high, confidence } = prediction
    const source =
      (rate ? facility.name + ' rate card' : 'Bhopal benchmark') + ' · ' + prediction.source
    const split = (label, share) => ({
      label,
      low: Math.round(low * share),
      high: Math.round(high * share),
      source,
    })
    const lineItems = [split('Procedure and staff', 0.65), split('Supplies', 0.2)]
    lineItems.push({
      label: 'Facility and room',
      low: low - lineItems[0].low - lineItems[1].low,
      high: high - lineItems[0].high - lineItems[1].high,
      source,
    })
    const entry = {
      estimateId: id('E'),
      caseId: c?.caseId || '',
      procedureId: proc.procedureId,
      facilityId: facility?.facilityId || '',
      low,
      high,
      confidence,
      lineItems,
      additionalExpenses: [
        {
          label: 'Tests and medicines if excluded',
          low: 0,
          high: Math.round(high * 0.09),
        },
        {
          label: 'Travel & follow-up allowance',
          low: Math.round(low * 0.03),
          high: Math.round(high * 0.08),
        },
      ],
      label: 'Indicative estimate',
    }
    await Estimate.create({ ...entry, owner: req.user.id })
    return entry
  }),
)
router.get(
  '/estimate/:id',
  route(async (req) => found(await ownEstimate(req, req.params.id))),
)
router.get(
  '/savings/:id',
  route(async (req) => {
    const e = found(await ownEstimate(req, req.params.id))
    const query = new URLSearchParams({ caseId: e.caseId || '', procedureId: e.procedureId })
    const listing = await internalFetch(req, 'care/offers?' + query, { fallback: { offers: [] } })
    const best = listing.offers[0]
    const c = await getCase(req, e.caseId)
    return {
      estimate: e,
      best: best || null,
      schemes: c?.eligibleSchemes || [],
      medicines: await internalFetch(req, 'intake/medicine-prices', { fallback: [] }),
      savings:
        process.env.NODE_ENV === 'production' || !best || referenceFor(e)
          ? null
          : Math.max(0, e.high - (best?.packagePrice ?? e.high)),
    }
  }),
)
router.post(
  '/audit',
  route(async (req, b) => {
    const billAmount = amount(b.billAmount)
    check(Boolean(b.estimateId) !== Boolean(b.bookingId), 'Pick one reference')
    const estimate = b.estimateId ? found(await ownEstimate(req, string(b.estimateId))) : null
    const reference = b.bookingId
      ? (
          await internalFetch(req, 'care/bookings/' + encodeURIComponent(string(b.bookingId)), {
            fallback: sampleBooking,
          })
        ).lockedPrice
      : estimate.high
    const excess = Math.max(0, Math.round((billAmount - reference) * 100) / 100)
    const reason = referenceFor(estimate)
      ? 'Compared with a published cost reference. Eligibility, implants, ward and services can change the amount. A difference alone does not establish overcharging.'
      : excess
        ? 'Above the reference amount. Check itemized charges, exclusions and additional services with the billing desk. This does not establish fraud.'
        : 'Within the chosen reference amount. Individual items have not been verified.'
    return Audit.create({
      owner: req.user.id,
      duplicateCount: amount(b.duplicateCount ?? 0, 0, 6000),
      auditId: id('A'),
      estimateId: b.estimateId,
      bookingId: b.bookingId,
      reference,
      billAmount,
      excess,
      reason,
    })
  }),
)
router.get(
  '/audit/:id',
  route(async (req) =>
    found(await Audit.findOne({ owner: req.user.id, auditId: req.params.id }, publicFields)),
  ),
)
export default router

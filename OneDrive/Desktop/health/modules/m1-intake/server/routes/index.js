import { fail } from '../../../../base/server/http.js'
import { Router } from 'express'
import { requireAuth, requireRole } from '../../../../base/server/auth.js'
import directory from '../../emergency.json' with { type: 'json' }
import { Procedure } from '../../../../base/server/models.js'
import {
  check,
  amount,
  id,
  route,
  string,
  found,
  publicFields,
} from '../../../../base/server/records.js'
import { photoData, inspectPhoto } from '../services/photo.js'
import { rateLimit } from 'express-rate-limit'
import { lookup } from '../services/groq.js'
import { publicTests } from '../../terms.js'
import { seal, unseal } from '../../../../base/server/vault.js'
import { answers, screen } from '../../schemes.js'
import { internalFetch, internalOnly, isInternal } from '../../../../base/server/internalFetch.js'
import { redFlag, emergencyText } from '../../../../base/shared/safety.js'
import { injuryRisk } from '../../../../base/shared/injury.js'
import { reportReply } from '../../../../base/shared/guidance.js'
import { answerQuestion } from '../services/navigation.js'
import { providerStatus } from '../services/providers.js'
import { medicines } from '../services/medicines.js'
import Case from '../models/IntakeCases.js'
const router = Router()
router.get(
  '/capabilities',
  route(() => providerStatus()),
)
router.use(requireAuth, requireRole('patient'))
function decode(row, includeAnswers = false, includePhoto = false) {
  const { sealedText, ...data } = row
  delete data.consentAt
  const privateText = unseal(sealedText, data.userId + ':' + data.caseId)
  if (
    redFlag(privateText.problemText, privateText.reportSummary) ||
    injuryRisk(privateText.problemText) ||
    injuryRisk(privateText.reportSummary)
  )
    data.urgency = 'emergency'
  const { screening, photo, ...texts } = privateText
  if (screening)
    data.eligibleSchemes = screen(
      { ...screening, procedureId: data.procedureId },
      data.language,
    ).map(({ name, reason, status }) => ({ name, reason: status + ' · ' + reason }))
  return {
    ...data,
    ...texts,
    ...(includeAnswers === true && { screening }),
    ...(includePhoto && { photo: photo || '' }),
  }
}
router.post(
  '/photo-review',
  rateLimit({
    windowMs: 600000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      ok: false,
      error: { code: 'RATE_LIMIT', message: 'Photo review limit reached. Try later.' },
    },
  }),
  route(async (req, b) => {
    if (redFlag(b.text) || injuryRisk(b.text)) throw fail(409, 'EMERGENCY', emergencyText.en)
    return inspectPhoto(b)
  }),
)
const assistanceLimit = rateLimit({
  windowMs: 60000,
  limit: 25,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user.id,
  message: { ok: false, error: { code: 'RATE_LIMIT', message: 'Please try again in a minute.' } },
})
for (const task of ['chat', 'report'])
  router.post(
    task === 'chat' ? '/chat' : '/reports',
    assistanceLimit,
    route(async (req, b) => {
      const language = b.language === 'hi' ? 'hi' : 'en'
      const history = Array.isArray(b.history)
        ? b.history
            .slice(-3)
            .map((turn) => (typeof turn?.text === 'string' ? turn.text.slice(0, 1000) : ''))
        : []
      const disclaimer =
        language === 'hi'
          ? 'यह निदान नहीं है। डॉक्टर से पुष्टि करें।'
          : 'Guidance only. Confirm with a doctor.'
      if (redFlag(b.text, ...history) || (task === 'report' && injuryRisk(b.text)))
        return { urgency: 'emergency', reply: emergencyText[language], language, disclaimer }
      if (task === 'chat')
        return {
          ...(await answerQuestion(string(b.text, 1000), language, history.at(-1))),
          disclaimer,
        }
      // Older clients may supply raw report text. Never forward it outside the app.
      if (b.text)
        return { reply: reportReply(string(b.text, 6000), language), language, disclaimer }
      check(
        Array.isArray(b.terms) &&
          b.terms.length > 0 &&
          b.terms.length <= 4 &&
          b.terms.every((id) => typeof id === 'string' && Object.hasOwn(publicTests, id)),
        'Unknown report term',
      )
      const info = await Promise.all(
        [...new Set(b.terms)].map((id) => lookup('term', id, language)),
      )
      return { terms: info.filter(Boolean), language, disclaimer }
    }),
  )
router.delete(
  '/me',
  internalOnly,
  route(async (req) => {
    const userId = req.user.id
    const caseIds = await Case.distinct('caseId', { userId })
    for (const name of ['intake_chats', 'intake_reports'])
      await Case.db.collection(name).deleteMany({ $or: [{ userId }, { caseId: { $in: caseIds } }] })
    await Case.deleteMany({ userId })
    return { deleted: true }
  }),
)
router.get(
  '/procedures',
  route(() => Procedure.find({}, publicFields)),
)
router.get(
  '/cases',
  route(async (req) =>
    (await Case.find({ userId: req.user.id }, publicFields).sort({ createdAt: -1 }).lean()).map(
      (row) => decode(row),
    ),
  ),
)
router.post(
  '/cases',
  route(async (req, b) => {
    if (
      redFlag(b.problemText, b.reportSummary) ||
      injuryRisk(b.problemText) ||
      injuryRisk(b.reportSummary) ||
      b.urgency === 'emergency'
    )
      return { urgency: 'emergency', message: emergencyText[b.language] || emergencyText.en }
    check(b.consent === true || b.consent === 'yes', 'Consent is required to save a case')
    const problemText = string(b.problemText, 3000),
      city = string(b.city),
      budget = amount(b.budget, 0)
    const procedure = found(await Procedure.findOne({ procedureId: string(b.procedureId) }))
    const urgency = b.urgency || 'planned'
    check(['planned', 'soon', 'emergency'].includes(urgency))
    if (b.age !== undefined && b.age !== '')
      check(Number.isInteger(amount(b.age, 0, 125)), 'Use whole years')
    const screening = answers(b)
    const eligibleSchemes = screen(
      { ...screening, procedureId: procedure.procedureId },
      b.language,
    ).map(({ name, reason, status }) => ({ name, reason: status + ' · ' + reason }))
    const entry = {
      caseId: id('C'),
      userId: req.user.id,
      problemText,
      city,
      budget,
      language: b.language === 'hi' ? 'hi' : 'en',
      specialty: procedure.specialty,
      procedureId: procedure.procedureId,
      urgency,
      reportSummary: b.reportSummary ? string(b.reportSummary, 6000) : '',
      eligibleSchemes,
    }
    const { problemText: problem, reportSummary, ...meta } = entry
    delete meta.eligibleSchemes
    await Case.create({
      ...meta,
      consentAt: new Date(),
      sealedText: seal(
        { problemText: problem, reportSummary, screening, photo: photoData(b.photo) },
        meta.userId + ':' + meta.caseId,
      ),
    })
    return entry
  }),
)
router.get(
  '/cases/:id',
  route(async (req) =>
    decode(
      found(
        await Case.findOne({ userId: req.user.id, caseId: req.params.id }, publicFields).lean(),
      ),
      false,
      !isInternal(req),
    ),
  ),
)
router.get(
  '/eligibility/:caseId',
  route(async (req) => {
    const where = { userId: req.user.id }
    if (req.params.caseId !== 'latest') where.caseId = req.params.caseId
    const row = await Case.findOne(where).sort({ createdAt: -1 }).lean()
    if (!row) return []
    const c = decode(row)
    if (c.urgency === 'emergency')
      throw fail(409, 'EMERGENCY', emergencyText[c.language] || emergencyText.en)
    return c.eligibleSchemes
  }),
)
router.get(
  '/scheme-guide/:caseId',
  route(async (req) => {
    const where = { userId: req.user.id }
    if (req.params.caseId !== 'latest') where.caseId = req.params.caseId
    const row = await Case.findOne(where).sort({ createdAt: -1 }).lean()
    if (!row && where.caseId) found(row)
    let screening = {}
    if (row) {
      const c = decode(row, true)
      if (c.urgency === 'emergency')
        throw fail(409, 'EMERGENCY', emergencyText[c.language] || emergencyText.en)
      screening = c.screening || {}
    }
    const guides = await internalFetch(req, 'cost/guides', { fallback: [] })
    return { screening, procedureId: row?.procedureId || '', guides, caseId: row?.caseId || '' }
  }),
)
router.get(
  '/medicine-prices',
  route(() =>
    medicines.map(({ generic, brand, price, jan, url }) => ({ generic, brand, price, jan, url })),
  ),
)
router.get(
  '/generic',
  route((req, b, q) => {
    const term = string(q.drug).toLowerCase()
    const normalize = (s) => s.toLowerCase().replace(/\s+/g, '')
    return medicines.filter((d) =>
      normalize(d.generic + ' ' + d.keywords).includes(normalize(term)),
    )
  }),
)
router.get(
  '/emergency',
  route(() => directory),
)
export default router

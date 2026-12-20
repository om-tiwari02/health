import { Router } from 'express'
import { requireAuth, requireRole } from '../../../../base/server/auth.js'
import { asyncHandler, ok } from '../../../../base/server/http.js'
import { complete } from '../services/groq.js'
import { responses } from '../../mocks/responses.js'
const router = Router()
router.use(requireAuth)
function guidance(task) {
  return asyncHandler(async (req, res) => {
    if (req.body?.provider !== 'groq') return ok(res, responses[task](req.body))
    res.set('Cache-Control', 'no-store')
    return ok(res, await complete(task, req.body))
  })
}
// TODO(M1): Validate multilingual guidance with clinical reviewers.
router.post('/chat', requireRole('patient'), guidance('chat'))
// TODO(M1): Persist a user-owned case.
router.post('/cases', requireRole('patient'), (req, res) =>
  ok(res, responses.create({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M1): Authorize case access.
router.get('/cases/:id', requireRole('patient'), (req, res) =>
  ok(res, responses.caseById({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M1): Add consent-aware file extraction. Groq currently accepts pasted text.
router.post('/reports', requireRole('patient'), guidance('report'))
// TODO(M1): Apply verified scheme rules.
router.get('/eligibility/:caseId', requireRole('patient'), (req, res) =>
  ok(res, responses.schemes({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M1): Match by ingredient and strength.
router.get('/generic', requireRole('patient'), (req, res) =>
  ok(res, responses.generic({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M1): Query catalog with coordinates.
router.get('/emergency', requireRole('patient'), (req, res) =>
  ok(res, responses.emergency({ ...req.query, ...req.body, ...req.params })),
)
export default router

import { Router } from 'express'
import { requireAuth, requireRole } from '../../../../base/server/auth.js'
import { ok } from '../../../../base/server/http.js'
import { responses } from '../../mocks/responses.js'
const router = Router()
router.use(requireAuth)
// TODO(M2): Generate and save ranges.
router.post('/estimate', requireRole('patient'), (req, res) =>
  ok(res, responses.create({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M2): Load an authorized estimate.
router.get('/estimate/:id', requireRole('patient'), (req, res) =>
  ok(res, responses.read({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M2): Load catalog and case context.
router.get('/procedures', requireRole('patient'), (req, res) =>
  ok(res, responses.options({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M2): Accept and compare a bill.
router.post('/audit', requireRole('patient'), (req, res) =>
  ok(res, responses.audit({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M2): Fetch discrepancy report.
router.get('/audit/:id', requireRole('patient'), (req, res) =>
  ok(res, responses.review({ ...req.query, ...req.body, ...req.params })),
)
export default router

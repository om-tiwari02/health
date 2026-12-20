import { Router } from 'express'
import { requireAuth, requireRole } from '../../../../base/server/auth.js'
import { ok } from '../../../../base/server/http.js'
import { responses } from '../../mocks/responses.js'
const router = Router()
router.use(requireAuth)
// TODO(M3): Query catalog by specialty, location and constraints.
router.get('/facilities', requireRole('patient'), (req, res) =>
  ok(res, responses.list({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M3): Read verified facility details.
router.get('/facilities/:id', requireRole('patient'), (req, res) =>
  ok(res, responses.detail({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M3): Validate and compare two to four facilities.
router.post('/compare', requireRole('patient'), (req, res) =>
  ok(res, responses.compare({ ...req.query, ...req.body, ...req.params })),
)
// TODO(M3): Rank using consented case inputs.
router.post('/rank', requireRole('patient'), (req, res) =>
  ok(res, responses.rank({ ...req.query, ...req.body, ...req.params })),
)
export default router

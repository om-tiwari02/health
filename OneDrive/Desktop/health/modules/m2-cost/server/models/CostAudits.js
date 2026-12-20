import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M2): Complete audits validation and indexes
export default mongoose.model(
  'CostAudits',
  new mongoose.Schema({ auditId: String, billAmount: Number }, { timestamps: true }),
  collectionName('cost', 'audits'),
)

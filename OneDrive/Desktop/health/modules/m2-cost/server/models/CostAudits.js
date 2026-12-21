import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
export default mongoose.model(
  'CostAudits',
  new mongoose.Schema(
    {
      auditId: { type: String, unique: true },
      owner: String,
      estimateId: String,
      bookingId: String,
      billAmount: Number,
      reference: Number,
      excess: Number,
      reason: String,
      duplicateCount: Number,
    },
    { timestamps: true },
  ),
  collectionName('cost', 'audits'),
)

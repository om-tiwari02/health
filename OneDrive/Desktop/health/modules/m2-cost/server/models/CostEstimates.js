import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M2): Complete estimates validation and indexes
export default mongoose.model(
  'CostEstimates',
  new mongoose.Schema(
    { estimateId: String, caseId: String, low: Number, high: Number },
    { timestamps: true },
  ),
  collectionName('cost', 'estimates'),
)

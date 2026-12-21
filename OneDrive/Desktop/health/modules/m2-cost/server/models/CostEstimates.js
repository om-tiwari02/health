import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
export default mongoose.model(
  'CostEstimates',
  new mongoose.Schema(
    {
      estimateId: { type: String, unique: true },
      owner: { type: String, index: true },
      caseId: String,
      procedureId: String,
      facilityId: String,
      low: Number,
      high: Number,
      confidence: String,
      lineItems: Array,
      additionalExpenses: Array,
      label: String,
    },
    { timestamps: true },
  ),
  collectionName('cost', 'estimates'),
)

import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M1): Complete reports validation and indexes
export default mongoose.model(
  'IntakeReports',
  new mongoose.Schema({ caseId: String, summary: String }, { timestamps: true }),
  collectionName('intake', 'reports'),
)

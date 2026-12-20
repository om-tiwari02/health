import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M1): Complete cases validation and indexes
export default mongoose.model(
  'IntakeCases',
  new mongoose.Schema(
    { caseId: String, userId: String, problemText: String },
    { timestamps: true },
  ),
  collectionName('intake', 'cases'),
)

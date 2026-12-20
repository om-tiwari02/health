import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M4): Complete plans validation and indexes
export default mongoose.model(
  'CarePlans',
  new mongoose.Schema({ planId: String, caseId: String, steps: Array }, { timestamps: true }),
  collectionName('care', 'plans'),
)

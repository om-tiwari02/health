import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M1): Complete schemes validation and indexes
export default mongoose.model(
  'IntakeSchemes',
  new mongoose.Schema({ name: String, reason: String }, { timestamps: true }),
  collectionName('intake', 'schemes'),
)

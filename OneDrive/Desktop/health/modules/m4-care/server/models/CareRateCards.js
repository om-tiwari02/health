import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M4): Complete rate_cards validation and indexes
export default mongoose.model(
  'CareRateCards',
  new mongoose.Schema(
    { procedureId: String, facilityId: String, rate: Number },
    { timestamps: true },
  ),
  collectionName('care', 'rate_cards'),
)

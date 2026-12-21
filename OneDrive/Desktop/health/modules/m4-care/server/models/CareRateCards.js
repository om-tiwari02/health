import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
export default mongoose.model(
  'CareRateCards',
  new mongoose.Schema(
    { facilityId: { type: String, unique: true }, rates: { type: Map, of: Number } },
    { timestamps: true },
  ),
  collectionName('care', 'rate_cards'),
)

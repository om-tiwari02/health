import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M4): Complete slots validation and indexes
export default mongoose.model(
  'CareSlots',
  new mongoose.Schema(
    { slotId: String, facilityId: String, packagePrice: Number },
    { timestamps: true },
  ),
  collectionName('care', 'slots'),
)

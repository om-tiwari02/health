import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
export default mongoose.model(
  'CareSlots',
  new mongoose.Schema(
    {
      slotId: { type: String, unique: true },
      facilityId: String,
      procedureId: String,
      date: String,
      packagePrice: Number,
      floorPrice: { type: Number, select: false },
      inclusions: [String],
      exclusions: [String],
      status: String,
    },
    { timestamps: true },
  ),
  collectionName('care', 'slots'),
)

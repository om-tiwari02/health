import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
export default mongoose.model(
  'DiscoverFacilityMeta',
  new mongoose.Schema(
    {
      facilityId: { type: String, required: true, unique: true },
      rating: { type: Number, min: 0, max: 5 },
      services: [String],
      low: Number,
      high: Number,
    },
    { timestamps: true },
  ),
  collectionName('discover', 'facility_meta'),
)

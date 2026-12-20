import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M3): Complete facility_meta validation and indexes
export default mongoose.model(
  'DiscoverFacilityMeta',
  new mongoose.Schema(
    { facilityId: String, rating: Number, services: [String] },
    { timestamps: true },
  ),
  collectionName('discover', 'facility_meta'),
)

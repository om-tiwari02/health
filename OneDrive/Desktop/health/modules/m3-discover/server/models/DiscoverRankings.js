import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M3): Complete rankings validation and indexes
export default mongoose.model(
  'DiscoverRankings',
  new mongoose.Schema({ caseId: String, facilityIds: [String] }, { timestamps: true }),
  collectionName('discover', 'rankings'),
)

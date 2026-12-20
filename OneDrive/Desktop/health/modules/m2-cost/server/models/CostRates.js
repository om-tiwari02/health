import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M2): Complete rates validation and indexes
export default mongoose.model(
  'CostRates',
  new mongoose.Schema({ procedureId: String, rate: Number }, { timestamps: true }),
  collectionName('cost', 'rates'),
)

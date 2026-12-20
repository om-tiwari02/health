import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M2): Complete model_meta validation and indexes
export default mongoose.model(
  'CostModelMeta',
  new mongoose.Schema({ version: String, source: String }, { timestamps: true }),
  collectionName('cost', 'model_meta'),
)

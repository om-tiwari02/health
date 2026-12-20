import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M1): Complete generics validation and indexes
export default mongoose.model(
  'IntakeGenerics',
  new mongoose.Schema({ brand: String, price: Number }, { timestamps: true }),
  collectionName('intake', 'generics'),
)

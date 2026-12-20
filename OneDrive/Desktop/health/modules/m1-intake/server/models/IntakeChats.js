import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M1): Complete chats validation and indexes
export default mongoose.model(
  'IntakeChats',
  new mongoose.Schema({ userId: String, text: String }, { timestamps: true }),
  collectionName('intake', 'chats'),
)

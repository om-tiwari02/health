import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M4): Complete reminders validation and indexes
export default mongoose.model(
  'CareReminders',
  new mongoose.Schema({ userId: String, date: Date, title: String }, { timestamps: true }),
  collectionName('care', 'reminders'),
)

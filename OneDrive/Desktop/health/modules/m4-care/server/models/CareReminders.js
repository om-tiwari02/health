import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
export default mongoose.model(
  'CareReminders',
  new mongoose.Schema({ owner: String, title: String, date: String }, { timestamps: true }),
  collectionName('care', 'reminders'),
)

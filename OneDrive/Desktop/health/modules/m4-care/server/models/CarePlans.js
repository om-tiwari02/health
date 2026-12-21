import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
export default mongoose.model(
  'CarePlans',
  new mongoose.Schema(
    {
      planId: { type: String, unique: true },
      owner: { type: String, index: true },
      caseId: String,
      name: String,
      facility: String,
      estimate: Number,
      actual: Number,
      bookingId: String,
      steps: [{ _id: false, id: String, title: String, status: String, spent: Number }],
    },
    { timestamps: true },
  ),
  collectionName('care', 'plans'),
)

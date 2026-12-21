import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
export default mongoose.model(
  'IntakeCases',
  new mongoose.Schema(
    {
      caseId: { type: String, unique: true },
      userId: { type: String, index: true },
      sealedText: { type: String, required: true },
      consentAt: Date,
      language: String,
      specialty: String,
      procedureId: String,
      urgency: String,
      budget: Number,
      city: String,

      eligibleSchemes: [{ _id: false, name: String, reason: String }],
    },
    { timestamps: true },
  ),
  collectionName('intake', 'cases'),
)

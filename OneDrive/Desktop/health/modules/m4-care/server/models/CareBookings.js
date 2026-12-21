import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
export default mongoose.model(
  'CareBookings',
  new mongoose.Schema(
    {
      bookingId: { type: String, unique: true },
      slotId: { type: String, unique: true },
      owner: { type: String, index: true },
      caseId: String,
      facilityId: String,
      rating: { type: Number, min: 1, max: 5 },
      completedAt: Date,
      billAmount: Number,
      lockedPrice: Number,
      acceptedAt: Date,
      terms: { type: mongoose.Schema.Types.Mixed },
      status: String,
      planId: String,
    },
    { timestamps: true },
  ),
  collectionName('care', 'bookings'),
)

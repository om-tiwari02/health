import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'
// TODO(M4): Complete bookings validation and indexes
export default mongoose.model(
  'CareBookings',
  new mongoose.Schema(
    { bookingId: String, slotId: String, lockedPrice: Number },
    { timestamps: true },
  ),
  collectionName('care', 'bookings'),
)

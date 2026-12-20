import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'

const osmTypes = ['node', 'way', 'relation']

const schema = new mongoose.Schema(
  {
    facilityId: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    osmId: {
      type: String,
      required: true,
      trim: true,
    },
    osmType: {
      type: String,
      required: true,
      enum: osmTypes,
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
    },
    ratingSource: {
      type: String,
      trim: true,
    },
    services: {
      type: [String],
      default: [],
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true },
)

// Rating is only meaningful when its source is defined.
schema.pre('validate', function (next) {
  if (this.rating !== undefined && this.rating !== null && !this.ratingSource) {
    return next(new Error('ratingSource is required when rating is provided'))
  }
  next()
})

schema.index({ osmId: 1, osmType: 1 }, { unique: true })
schema.index({ services: 1 })

export default mongoose.model(
  'DiscoverFacilityMeta',
  schema,
  collectionName('discover', 'facility_meta'),
)

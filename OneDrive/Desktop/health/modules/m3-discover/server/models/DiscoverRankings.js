import mongoose from 'mongoose'
import { collectionName } from '../../../../base/server/db.js'

const schema = new mongoose.Schema(
  {
    caseId: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    facilityIds: {
      type: [String],
      required: true,
      validate: {
        validator: (ids) =>
          Array.isArray(ids) &&
          ids.length > 0 &&
          ids.every((id) => typeof id === 'string' && id.trim().length > 0),
        message: 'facilityIds must be a non-empty array of non-empty strings',
      },
    },
    rankingScores: {
      type: [Number],
      default: [],
    },
    rankingExplanations: {
      type: [String],
      default: [],
    },
    preferencesUsed: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true },
)

// Parallel arrays must have matching lengths when provided.
schema.pre('validate', function (next) {
  const { facilityIds, rankingScores, rankingExplanations } = this
  if (rankingScores.length > 0 && rankingScores.length !== facilityIds.length) {
    return next(new Error('rankingScores length must match facilityIds length'))
  }
  if (
    rankingExplanations.length > 0 &&
    rankingExplanations.length !== facilityIds.length
  ) {
    return next(new Error('rankingExplanations length must match facilityIds length'))
  }
  next()
})

schema.index({ createdAt: -1 })

export default mongoose.model(
  'DiscoverRankings',
  schema,
  collectionName('discover', 'rankings'),
)

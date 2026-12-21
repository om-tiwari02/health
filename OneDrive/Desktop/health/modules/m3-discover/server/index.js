import Meta from './models/DiscoverFacilityMeta.js'
import sample from '../mocks/facilities.json' with { type: 'json' }
export { default } from './routes/index.js'
export async function initialize() {
  if (process.env.NODE_ENV === 'production' || Meta.db.readyState !== 1) return
  await Meta.init()
  await Meta.bulkWrite(
    sample.map(({ facilityId, rating, services, low, high }) => ({
      updateOne: {
        filter: { facilityId },
        update: { $setOnInsert: { facilityId, rating, services, low, high } },
        upsert: true,
        timestamps: false,
      },
    })),
  )
}

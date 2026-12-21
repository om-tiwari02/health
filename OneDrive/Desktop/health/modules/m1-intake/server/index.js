import Case from './models/IntakeCases.js'
import { seal } from '../../../base/server/vault.js'
export { default } from './routes/index.js'
export async function initialize() {
  if (Case.db.readyState !== 1) return
  for await (const row of Case.collection.find({ sealedText: { $exists: false } })) {
    const { userId, caseId, problemText = '', reportSummary = '' } = row
    const sealedText = seal({ problemText, reportSummary }, userId + ':' + caseId)
    await Case.collection.updateOne(
      { _id: row._id, sealedText: { $exists: false } },
      { $set: { sealedText }, $unset: { problemText: '', reportSummary: '' } },
    )
  }
}

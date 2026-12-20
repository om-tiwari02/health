import bcrypt from 'bcrypt'
import { connectDB, closeDB } from './db.js'
import { User, Profile, Procedure, Facility } from './models.js'
import procedures from '../shared/procedures.json' with { type: 'json' }
import facilities from '../shared/facilities.json' with { type: 'json' }
import accounts from '../shared/demo.json' with { type: 'json' }
try {
  await connectDB()
  for (const { password, ...account } of accounts) {
    const user = await User.findOneAndUpdate(
      { email: account.email },
      { ...account, passwordHash: await bcrypt.hash(password, 12) },
      { upsert: true, new: true },
    )
    if (user.role === 'patient')
      await Profile.updateOne(
        { userId: user.id },
        { $setOnInsert: { age: 42, city: 'Bhopal', allergies: [], consentGiven: false } },
        { upsert: true },
      )
  }
  for (const p of procedures)
    await Procedure.updateOne({ procedureId: p.procedureId }, p, { upsert: true })
  for (const f of facilities)
    await Facility.updateOne({ facilityId: f.facilityId }, f, { upsert: true })
  console.log('Seeded 3 demo accounts, 10 procedures and 10 facilities')
} finally {
  await closeDB()
}

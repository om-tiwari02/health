import mongoose from 'mongoose'
import { Facility, Procedure, User } from './models.js'
import procedures from '../shared/procedures.json' with { type: 'json' }
import { directory } from '../shared/directory.js'
import { randomBytes } from 'node:crypto'
import bcrypt from 'bcrypt'

export async function prepareLiveDatabase() {
  const topology = await mongoose.connection.db.admin().command({ hello: 1 })
  if (!topology.setName && topology.msg !== 'isdbgrid')
    throw Error('Use a MongoDB replica set for bookings')
  if (
    (await User.exists({ email: /\.test$/i })) ||
    (await Facility.exists({
      $or: [
        { partner: { $ne: true } },
        { facilityId: { $nin: directory.map((f) => f.facilityId) } },
      ],
    }))
  )
    throw Error('Use a separate production database without demo records')
  mongoose.set('transactionAsyncLocalStorage', true)
  await Promise.all([User.init(), Procedure.init(), Facility.init()])
  await Procedure.bulkWrite(
    procedures.map((p) => ({
      updateOne: { filter: { procedureId: p.procedureId }, update: { $set: p }, upsert: true },
    })),
  )
}

// Operator only. Use a dedicated staff mailbox and verify hospital authority offline first.
export async function provisionPartner({ email, facilityId, approval }) {
  const facility = directory.find((f) => f.facilityId === facilityId)
  if (
    !facility ||
    !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email || '') ||
    /\.test$/i.test(email) ||
    !/^[\w.-]{4,80}$/.test(approval || '')
  )
    throw Error('Supply directory ID, dedicated staff email and approval reference')
  const passwordHash = await bcrypt.hash(randomBytes(36).toString('hex'), 12)
  await mongoose.connection.transaction(async () => {
    if (await User.exists({ email })) throw Error('Use an unused hospital mailbox')
    await Facility.updateOne(
      { facilityId },
      { $set: { ...facility, partner: true } },
      { upsert: true },
    )
    await User.create({
      name: facility.name,
      role: 'hospital_admin',
      facilityId,
      email,
      approvalRef: approval,
      passwordHash,
      emailVerified: true,
    })
  })
}

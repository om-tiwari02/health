import { sandbox, journey } from './journey.js'
const test = await sandbox()
try {
  const ids = await journey(test)
  const { default: users } = await import('../../shared/demo.json', { with: { type: 'json' } })
  const { token, user } = await test.call('auth/login', null, users[0])
  const modules = test.app.locals.modules
  modules.delete('care')
  const demo = await test.call('cost/procedures', token)
  if (demo.bookings[0]?.bookingId !== 'B101') throw Error('Missing care fallback')
  await test.call('discover/facilities?lat=23.23&lng=77.41&caseId=&procedureId=', token)
  modules.add('care')
  modules.delete('intake')
  await test.call('care/offers?caseId=C101', token)
  modules.add('intake')
  await test.call('care/offers?caseId=C101', token, undefined, 'GET', 404)
  const mongoose = (await import('mongoose')).default
  const db = mongoose.connection.db
  const before = await db.collection('care_bookings').findOne({ bookingId: ids.bookingId })
  await test.call('account', token, { confirm: true, password: users[0].password }, 'DELETE')
  for (const name of [
    'care_reminders',
    'care_plans',
    'care_bookings',
    'cost_estimates',
    'cost_audits',
    'intake_cases',
  ]) {
    if (
      await db.collection(name).countDocuments({ $or: [{ owner: user.id }, { userId: user.id }] })
    )
      throw Error('Incomplete deletion ' + name)
  }
  if (!(await db.collection('care_slots').findOne({ slotId: before.slotId, status: 'open' })))
    throw Error('Slot unavailable after deletion')
  console.log('Patient and hospital journey passed')
} finally {
  await test.close()
}

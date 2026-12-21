process.env.NODE_ENV = 'production'
const { connectDB, closeDB } = await import('./db.js')
const { prepareLiveDatabase, provisionPartner } = await import('./live.js')
try {
  await connectDB()
  await prepareLiveDatabase()
  const [facilityId, email, approval] = process.argv.slice(2)
  await provisionPartner({ facilityId, email, approval })
  console.log('Partner account created. Use Forgot password to set a password via email, then select Hospital admin.')
} finally {
  await closeDB()
}

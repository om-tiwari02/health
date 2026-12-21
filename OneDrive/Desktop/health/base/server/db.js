import mongoose from 'mongoose'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { localDir, production } from './config.js'
let local
export async function connectDB() {
  let uri = process.env.MONGO_URI
  const atlasDev = !production && !uri && process.env.DEV_ATLAS === 'true'
  if (atlasDev) {
    uri = process.env.MONGODB_URI
    if (!uri?.startsWith('mongodb+srv://')) throw Error('Set MONGODB_URI for Atlas development')
  }
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server-core')
    const dbPath = join(localDir, 'mongo')
    await mkdir(dbPath, { recursive: true })
    local = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger', ip: '127.0.0.1' },
    })
    uri = local.getUri('care_navigator') + '?journal=true'
  }
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 15000,
    ...(atlasDev && { dbName: 'care_navigator_dev' }),
  })
  console.log(atlasDev ? 'MongoDB connected to Atlas development database' : 'MongoDB connected')
}
export async function closeDB() {
  // The local Windows process may stop before the next WiredTiger checkpoint.
  if (local && mongoose.connection.readyState === 1)
    await mongoose.connection.db.admin().command({ fsync: 1 })
  await mongoose.disconnect()
  if (local) await local.stop({ doCleanup: false })
}
export function collectionName(moduleId, name) {
  const prefix = moduleId.replace(/^m\d+-/, '')
  if (!/^[a-z][a-z0-9]*$/.test(prefix) || !/^([a-z0-9]+_)*[a-z0-9]+$/.test(name))
    throw new Error('Invalid collection name')
  return prefix + '_' + name
}

import mongoose from 'mongoose'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { localDir } from './config.js'
let local
export async function connectDB() {
  let uri = process.env.MONGO_URI
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server-core')
    const dbPath = join(localDir, 'mongo')
    await mkdir(dbPath, { recursive: true })
    local = await MongoMemoryServer.create({
      instance: { dbPath, storageEngine: 'wiredTiger', ip: '127.0.0.1' },
    })
    uri = local.getUri('care_navigator') + '?journal=true'
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 })
  console.log('MongoDB connected')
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

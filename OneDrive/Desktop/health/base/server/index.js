import { createApp } from './app.js'
import { connectDB, closeDB } from './db.js'
await connectDB()
const app = await createApp()
const server = app.listen(5000, '127.0.0.1', () =>
  console.log('API running on http://127.0.0.1:5000'),
)
for (const event of ['SIGINT', 'SIGTERM'])
  process.once(event, () =>
    server.close(async () => {
      await closeDB()
      process.exit(0)
    }),
  )

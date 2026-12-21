import { createApp } from './app.js'
import { connectDB, closeDB } from './db.js'
await connectDB()
const app = await createApp()
const port = Number(process.env.PORT || 5000)
const host = process.env.HOST || '127.0.0.1'
const server = app.listen(port, host, () => console.log('CareNav listening on port', port))
for (const event of ['SIGINT', 'SIGTERM'])
  process.once(event, () =>
    server.close(async () => {
      await closeDB()
      process.exit(0)
    }),
  )

import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import auth from './auth.js'
import { mountModules } from './loader.js'
import { errorHandler, fail } from './http.js'
export async function createApp() {
  const app = express()
  app.use(
    helmet(),
    cors({ origin: 'http://localhost:5173' }),
    express.json({ limit: '1mb' }),
    morgan('dev'),
  )
  app.use('/api/auth', auth)
  await mountModules(app)
  app.use((req, res, next) => next(fail(404, 'NOT_FOUND', 'Endpoint not found')))
  app.use(errorHandler)
  return app
}

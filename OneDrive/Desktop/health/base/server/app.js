import { production, root } from './config.js'
import { isInternal } from './internalFetch.js'
import { prepareLiveDatabase } from './live.js'
import { join } from 'node:path'
import { access } from 'node:fs/promises'
import mongoose from 'mongoose'
import account from './account.js'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import auth, { requireAuth, requireRole } from './auth.js'
import { Facility, Procedure } from './models.js'
import { amount, string, found, route, publicFields } from './records.js'
import { mountModules } from './loader.js'
import { errorHandler, fail } from './http.js'
export async function createApp() {
  const app = express()
  const dist = join(root, 'base/client/dist')
  if (production) {
    await access(join(dist, 'index.html'))
    await prepareLiveDatabase()
    if (process.env.TRUSTED_PROXY) app.set('trust proxy', process.env.TRUSTED_PROXY)
  }
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'worker-src': ["'self'", 'blob:'],
          'script-src': ["'self'", "'wasm-unsafe-eval'"],
          'img-src': [
            "'self'",
            'data:',
            'blob:',
            'https://tile.openstreetmap.org',
            'https://*.tile.openstreetmap.org',
          ],
          'frame-ancestors': ["'none'"],
        },
      },
      referrerPolicy: { policy: 'strict-origin' },
    }),
    (req, res, next) => {
      res.set('Cache-Control', 'no-store')
      next()
    },
    production
      ? (req, res, next) => {
          if (
            !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
            !isInternal(req) &&
            req.get('origin') !== process.env.APP_ORIGIN
          )
            return next(fail(403, 'ORIGIN', 'Unexpected request origin'))
          next()
        }
      : cors({ origin: 'http://localhost:5173' }),
    express.json({ limit: '1mb' }),
    morgan(':method :status :response-time ms'),
  )
  app.get('/livez', (req, res) => res.json({ ok: true }))
  app.get('/readyz', async (req, res) => {
    try {
      if (mongoose.connection.readyState !== 1) throw Error()
      await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 2000 })
      res.json({ ok: true })
    } catch {
      res.status(503).json({ ok: false })
    }
  })
  app.use('/api/account', account)
  app.use('/api/auth', auth)
  app.get(
    '/api/catalog',
    requireAuth,
    route(async () => ({
      facilities: await Facility.find({}, publicFields),
      procedures: await Procedure.find({}, publicFields),
    })),
  )
  app.patch(
    '/api/catalog/:id',
    requireAuth,
    requireRole('platform_admin'),
    route(async (req, b) =>
      found(
        await Facility.findOneAndUpdate(
          { facilityId: req.params.id },
          {
            name: string(b.name),
            area: string(b.area),
            lat: amount(b.lat, -90, 90),
            lng: amount(b.lng, -180, 180),
            emergency: b.emergency === true,
            ayushmanEmpanelled: b.ayushmanEmpanelled === true,
          },
          { returnDocument: 'after', projection: publicFields },
        ),
      ),
    ),
  )
  await mountModules(app)
  if (production) {
    for (const name of ['intake', 'cost', 'discover', 'care'])
      if (!app.locals.modules.has(name)) throw Error('Missing module ' + name)
    app.use('/api', (req, res, next) => next(fail(404, 'NOT_FOUND', 'Endpoint not found')))
    app.use(express.static(dist, { index: false, redirect: false }))
    app.get('/{*splat}', (req, res, next) =>
      req.accepts('html') && !req.path.startsWith('/assets/')
        ? res.sendFile(join(dist, 'index.html'))
        : next(),
    )
  }
  app.use((req, res, next) => next(fail(404, 'NOT_FOUND', 'Endpoint not found')))
  app.use(errorHandler)
  return app
}

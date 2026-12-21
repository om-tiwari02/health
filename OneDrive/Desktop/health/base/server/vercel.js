import express from 'express'
import { mountFrontend, securityHeaders } from './frontend.js'

async function startApi() {
  const { connectDB, closeDB } = await import('./db.js')
  const { createApp } = await import('./app.js')
  try {
    await connectDB()
    return await createApp()
  } catch (error) {
    await closeDB().catch(() => {})
    throw error
  }
}

// One startup per warm instance. A failed database connection must not kill static requests.
export function createGateway() {
  const app = express()
  let startup
  let retryAt = 0
  app.use(securityHeaders())
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  const revision = process.env.VERCEL_GIT_COMMIT_SHA?.match(/^[a-f0-9]{7,40}$/i)?.[0].slice(0, 7)
  app.get('/livez', (req, res) => res.json({ ok: true, revision }))
  app.get('/api/auth/me', (req, res, next) => {
    if (/(?:^|;\s*)__Host-care=/.test(req.headers.cookie || '')) return next()
    res
      .status(401)
      .json({ ok: false, error: { code: 'UNAUTHORIZED', message: 'Please sign in again' } })
  })
  app.use(async (req, res, next) => {
    if (!/^\/(api|readyz)(\/|$)/i.test(req.path)) return next()
    if (!startup && Date.now() >= retryAt) {
      startup = startApi().catch((error) => {
        const settings = error.message?.startsWith('Invalid production settings:')
        console.error('CareNav API startup failed', settings ? error.message : error.name)
        retryAt = Date.now() + 10000
        startup = undefined
        return null
      })
    }
    const api = await startup
    if (api) return api(req, res, next)
    res
      .status(503)
      .json({
        ok: false,
        error: {
          code: 'API_UNAVAILABLE',
          message: 'CareNav services are temporarily unavailable. Please try again later.',
        },
      })
  })
  mountFrontend(app)
  return app
}

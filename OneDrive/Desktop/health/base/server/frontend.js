import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import express from 'express'
import helmet from 'helmet'

export const dist = fileURLToPath(new URL('../client/dist/', import.meta.url))
export function securityHeaders() {
  return helmet({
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
  })
}

export function mountFrontend(app) {
  app.use(express.static(dist, { index: false, redirect: false }))
  app.get(['/favicon.ico', '/favicon.png'], (req, res) => res.sendFile(join(dist, 'mark.svg')))
  app.get('/{*splat}', (req, res, next) =>
    req.accepts('html') && !req.path.startsWith('/assets/')
      ? res.sendFile(join(dist, 'index.html'))
      : next(),
  )
}

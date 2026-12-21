import { readdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { root } from './config.js'
export async function mountModules(app, dir = join(root, 'modules')) {
  const modules = new Set()
  const unavailable = new Set()
  if (app.locals) app.locals.unavailable = unavailable
  if (app.locals) app.locals.modules = modules
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isDirectory()) continue
    let moduleId
    const load = (file) => import(pathToFileURL(join(dir, entry.name, file)).href)
    try {
      const { default: config } = await load('module.config.js')
      moduleId = config.id
      if (!/^[a-z][a-z0-9]*$/.test(config.id) || config.apiPrefix !== '/api/' + config.id)
        throw Error('Invalid module prefix')
      const { default: router, initialize } = await load('server/index.js')
      if (typeof router !== 'function') throw Error('Missing router')
      await initialize?.()
      app.use(config.apiPrefix, router)
      modules.add(config.id)
      console.log('Mounted', entry.name, config.apiPrefix)
    } catch (error) {
      if (process.env.NODE_ENV === 'production')
        throw Error('Failed to mount ' + entry.name, { cause: error })
      if (moduleId) unavailable.add(moduleId)
      console.warn('Skipping', entry.name, error.message)
    }
  }
}

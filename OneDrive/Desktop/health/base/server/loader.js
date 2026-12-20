import { readdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { root } from './config.js'
export async function mountModules(app, dir = join(root, 'modules')) {
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isDirectory()) continue
    const load = (file) => import(pathToFileURL(join(dir, entry.name, file)).href)
    try {
      const { default: config } = await load('module.config.js')
      if (!/^[a-z][a-z0-9]*$/.test(config.id) || config.apiPrefix !== '/api/' + config.id)
        throw Error('Invalid module prefix')
      const { default: router } = await load('server/index.js')
      if (typeof router !== 'function') throw Error('Missing router')
      app.use(config.apiPrefix, router)
      console.log('Mounted', entry.name, config.apiPrefix)
    } catch (error) {
      console.warn('Skipping', entry.name, error.message)
    }
  }
}

const configs = import.meta.glob('../../modules/*/module.config.js')
const routes = import.meta.glob('../../modules/*/client/routes.js')
const strings = import.meta.glob('../../modules/*/client/i18n.js')
function validConfig(config) {
  return (
    config?.id &&
    config.routePrefix === '/' + config.id &&
    config.name?.en &&
    config.name?.hi &&
    config.description?.en &&
    config.description?.hi &&
    Array.isArray(config.roles) &&
    Array.isArray(config.nav) &&
    config.nav.every(
      (item) => item?.label?.en && item.label.hi && item.path && Array.isArray(item.roles),
    )
  )
}
export async function loadModules() {
  const loaded = await Promise.all(
    Object.entries(configs).map(async ([key, load]) => {
      const dir = key.slice(0, key.lastIndexOf('/'))
      let config
      try {
        config = (await load()).default
        const pages = (await routes[dir + '/client/routes.js']()).default
        const dictionary = (await strings[dir + '/client/i18n.js']?.())?.default
        if (
          !validConfig(config) ||
          !Array.isArray(pages) ||
          pages.some(
            (page) =>
              !page?.component ||
              !Array.isArray(page.roles) ||
              !(
                page.path === config.routePrefix || page.path?.startsWith(config.routePrefix + '/')
              ),
          )
        )
          throw Error('Invalid module')
        return { ...config, pages, dictionary }
      } catch (e) {
        console.warn('Module failed to load', dir, e)
        if (validConfig(config)) return { ...config, pages: [], broken: true }
        return null
      }
    }),
  )
  return loaded.filter(Boolean)
}

import Catalog from './Catalog'
import { Component, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  Navigate,
  useLocation,
} from 'react-router-dom'
import {
  ArrowRight,
  Menu,
  ChevronDown,
  LogOut,
  MessagesSquare,
  Calculator,
  Hospital,
  ClipboardList,
  Layers,
  X,
} from 'lucide-react'
import { loadModules } from './modules'
import { Provider, useApp } from './context'
import { Button, Card, Loader, EmptyState } from './ui'
import Auth, { Brand, Language } from './Auth'
import '@fontsource-variable/dm-sans'
import '@fontsource/lora/latin-600-italic.css'
import './styles.css'
const visible = (items, user) => items.filter((i) => i.roles.includes(user.role))
function Notice({ id }) {
  const { t } = useApp()
  return (
    <Card>
      <EmptyState>
        <h1>{t(id)}</h1>
        <Button to="/">{t('home')}</Button>
      </EmptyState>
    </Card>
  )
}
class Boundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <Notice id="failed" /> : this.props.children
  }
}
function Home({ modules }) {
  const { lang, user, t } = useApp()
  return (
    <div className="stack">
      <section className="hero">
        <h1>
          {t('Hello', 'नमस्ते')}, {user.name.split(' ')[0]}!
        </h1>
        <p>{t('How can we help you today?', 'आज हम आपकी क्या मदद कर सकते हैं?')}</p>
      </section>
      {user.role === 'patient' && modules.some((m) => m.id === 'intake') && (
        <div className="row">
          <Button to="/intake/form">{t('Start or continue a case', 'केस शुरू करें या जारी रखें')}</Button>
          <Button variant="danger" to="/intake/emergency">
            {t('Emergency help', 'आपातकालीन सहायता')}
          </Button>
        </div>
      )}
      <h2 className="mt-3">{t('Your care tools', 'आपके उपकरण')}</h2>
      <div className="two">
        {modules.map((m) => {
          const Icon = { MessagesSquare, Calculator, Hospital, ClipboardList }[m.icon] || Layers
          const page = visible(m.pages, user)[0]
          return (
            <Link
              className="card module"
              key={m.id}
              to={page?.path || visible(m.nav, user)[0]?.path || m.routePrefix}
            >
              <span className="symbol">
                <Icon />
              </span>
              <div>
                <h2>{m.name[lang]}</h2>
                <p className="mt-1">{m.description[lang]}</p>
              </div>
              <ArrowRight size={21} />
            </Link>
          )
        })}
      </div>
      {user.role === 'platform_admin' ? (
        <Catalog />
      ) : (
        !modules.length && (
          <Card>
            <EmptyState>
              {t('No tools are assigned to this role yet.', 'इस भूमिका के लिए अभी कोई टूल नहीं है।')}
            </EmptyState>
          </Card>
        )
      )}
    </div>
  )
}
function Shell() {
  const { t, modules, user, logout, lang } = useApp()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const location = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.key])
  const allowed = visible(modules, user)
  const current = allowed.find((m) => location.pathname.split('/')[1] === m.routePrefix.slice(1))
  return (
    <>
      <header className="bg-white border-b">
        <div className="wrap bar">
          <Brand />
          <button
            aria-label="Menu"
            aria-expanded={open}
            className="lg:hidden ml-auto"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
          <nav className={open ? 'open' : ''} onClick={() => setOpen(false)}>
            <NavLink to="/">{t('home')}</NavLink>
            {allowed.map((m) => {
              const item = visible(m.nav, user)[0]
              return (
                item && (
                  <Link key={m.id} className={m === current ? 'active' : ''} to={item.path}>
                    {item.label[lang]}
                  </Link>
                )
              )
            })}
          </nav>
          <Language />
          <div className="relative">
            <button
              className="row gap-1"
              aria-expanded={menu}
              aria-label={user.name}
              onClick={() => setMenu(!menu)}
            >
              <span className="avatar">{user.name[0].toUpperCase()}</span>
              <ChevronDown size={16} />
            </button>
            {menu && (
              <div className="card absolute right-0 top-12 z-[1100] shadow-lg stack w-60">
                <div className="truncate">
                  {user.name}
                  <p>{t(user.role)}</p>
                </div>
                <Button onClick={logout} variant="secondary">
                  <LogOut size={16} />
                  {t('logout')}
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>
      <main
        className="wrap py-7 stack"
        onClick={() => {
          setMenu(false)
          setOpen(false)
        }}
      >
        {current && (
          <div className="subnav">
            {visible(current.nav, user).map((n) => (
              <NavLink key={n.path} end to={n.path}>
                {(n.title || n.label)[lang]}
              </NavLink>
            ))}
          </div>
        )}
        {current && ['cost', 'care', 'discover'].includes(current.id) && (
          <p className="text-sm rounded-xl bg-teal-50 px-4 py-3 text-teal-950">
            <strong>Indicative estimate</strong> ·{' '}
            {import.meta.env.PROD
              ? t(
                  'Sources include published guides, hospital offers and your own entries. Confirm inclusions and charges with the hospital.',
                  'स्रोत में प्रकाशित सूचियाँ, अस्पताल के ऑफ़र और आपकी प्रविष्टियाँ शामिल हैं। अस्पताल से पुष्टि करें।',
                )
              : t(
                  'Hospital rates and slots are based on available reference data. Public schedules have separate sources. Locks use accepted offers.',
                  'अस्पताल की दरें और स्लॉट उपलब्ध संदर्भ डेटा पर आधारित हैं। सरकारी दरों के स्रोत अलग हैं। तय कीमत स्वीकृत ऑफ़र से है।',
                )}
          </p>
        )}
        <Boundary key={location.key}>
          <Suspense fallback={<Loader />}>
            <Routes>
              <Route path="/" element={<Home modules={allowed} />} />
              {['/login', '/register'].map((p) => (
                <Route key={p} path={p} element={<Navigate replace to="/" />} />
              ))}
              {modules.map((m) => (
                <Route
                  key={m.id}
                  path={m.routePrefix + '/*'}
                  element={
                    !allowed.includes(m) ? (
                      <Notice id="denied" />
                    ) : m.broken ? (
                      <Notice id="failed" />
                    ) : (
                      <Notice id="missing" />
                    )
                  }
                />
              ))}
              {modules.flatMap((m) =>
                m.pages.map(({ path, roles, component: Page }) => (
                  <Route
                    key={path}
                    path={path}
                    element={
                      allowed.includes(m) && roles.includes(user.role) ? (
                        <Page />
                      ) : (
                        <Notice id="denied" />
                      )
                    }
                  />
                )),
              )}
              <Route path="*" element={<Notice id="missing" />} />
            </Routes>
          </Suspense>
        </Boundary>
        <footer className="text-center text-sm text-slate-600 py-5">
          {import.meta.env.PROD ? t('notice') : t('demo')}
        </footer>
      </main>
    </>
  )
}
function App() {
  const { user, loading, sessionError, t } = useApp()
  if (loading) return <Loader />
  if (sessionError)
    return (
      <main className="wrap py-7">
        <Card className="stack">
          <h1>{t('Could not reconnect to CareNav', 'CareNav से कनेक्ट नहीं हो पाया')}</h1>
          <Button onClick={() => window.location.reload()}>{t('Try again', 'फिर कोशिश करें')}</Button>
        </Card>
      </main>
    )
  return user ? (
    <Shell />
  ) : (
    <Routes>
      <Route path="/login" element={<Auth />} />
      <Route path="/register" element={<Auth key="register" register />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
loadModules().then((modules) =>
  createRoot(document.getElementById('root')).render(
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Provider modules={modules}>
        <App />
      </Provider>
    </BrowserRouter>,
  ),
)

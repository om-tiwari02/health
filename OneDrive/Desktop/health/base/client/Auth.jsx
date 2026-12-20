import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  Building2,
  ShieldCheck,
  ArrowRight,
  Languages,
} from 'lucide-react'
import { Input, Button, Alert, Tabs } from './ui'
import { useApp } from './context'
import demos from '../shared/demo.json'
export function Brand() {
  return (
    <Link to="/" className="brand">
      <img width="40" height="40" src="/mark.svg" alt="" />
      Care<span>Nav</span>
    </Link>
  )
}
export function Language() {
  const { lang, setLang } = useApp()
  return (
    <Tabs
      value={lang}
      onChange={setLang}
      options={[
        {
          label: (
            <>
              <Languages size={16} /> English
            </>
          ),
          value: 'en',
        },
        { label: 'हिन्दी', value: 'hi' },
      ]}
    />
  )
}
export default function Auth({ register = false }) {
  const { authenticate, t } = useApp()
  const [visible, show] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function login(data, action = 'login') {
    setError('')
    setBusy(true)
    try {
      await authenticate(action, data)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const title = register ? t('Create account', 'खाता बनाएँ') : t('Welcome back', 'फिर से स्वागत है')
  return (
    <main className="auth">
      <section className="scene">
        <Brand />
        <div className="pitch">
          <h1>
            {t('Affordable care,', 'किफ़ायती इलाज,')}
            <br />
            <em>{t('closer to home.', 'आपके करीब।')}</em>
          </h1>
          <p>
            {t(
              'Compare hospitals, estimate treatment costs, and plan your care in one place.',
              'अस्पतालों की तुलना करें, इलाज का खर्च जानें और अपनी देखभाल की योजना बनाएँ।',
            )}
          </p>
        </div>
        <img className="art" src="/bhopal.svg" alt="" />
      </section>
      <section className="signin">
        <header>
          <div className="lg:hidden">
            <Brand />
          </div>
          <Language />
        </header>
        <div className="authbox">
          <h1>{title}</h1>
          <p className="mt-2 mb-7">
            {register
              ? t('Register as a patient to get started.', 'मरीज़ के रूप में पंजीकरण करें।')
              : t('Sign in to your CareNav account.', 'अपने CareNav खाते में साइन इन करें।')}
          </p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              login(
                Object.fromEntries(new FormData(e.currentTarget)),
                register ? 'register' : 'login',
              )
            }}
          >
            {register && (
              <Input
                name="name"
                label={t('Full name', 'पूरा नाम')}
                required
                icon={UserRound}
                autoComplete="name"
              />
            )}
            <Input
              label={t('Email address', 'ईमेल पता')}
              name="email"
              type="email"
              icon={Mail}
              required
              placeholder={t('Enter your email', 'अपना ईमेल डालें')}
              autoComplete="email"
            />
            <Input
              label={t('Password', 'पासवर्ड')}
              name="password"
              type={visible ? 'text' : 'password'}
              icon={LockKeyhole}
              minLength={8}
              autoComplete={register ? 'new-password' : 'current-password'}
              required
              placeholder={
                register
                  ? t('At least 8 characters', 'कम से कम 8 अक्षर')
                  : t('Enter your password', 'अपना पासवर्ड डालें')
              }
              end={
                <button
                  type="button"
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                  aria-label={t('Show password', 'पासवर्ड दिखाएँ')}
                  aria-pressed={visible}
                  onClick={() => show(!visible)}
                >
                  {visible ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              }
            />
            {error && <Alert danger>{error}</Alert>}
            <Button type="submit" disabled={busy} className="mt-1">
              {busy ? t('loading') : register ? title : t('Sign in', 'साइन इन करें')}{' '}
              <ArrowRight size={20} />
            </Button>
          </form>
          <p className="text-center text-[15px] mt-5">
            {register
              ? t('Already registered?', 'पहले से खाता है?')
              : t('New to CareNav?', 'CareNav पर नए हैं?')}{' '}
            <Link
              className="font-bold text-brand hover:underline"
              to={register ? '/login' : '/register'}
            >
              {register ? t('Sign in', 'साइन इन करें') : t('Create account', 'खाता बनाएँ')}
            </Link>
          </p>
          {!register && (
            <>
              <div className="separator">{t('Quick demo login', 'डेमो लॉगिन')}</div>
              <div className="grid grid-cols-3 gap-3">
                {demos.map(({ email, password, role }, i) => {
                  const Icon = [UserRound, Building2, ShieldCheck][i]
                  return (
                    <button
                      key={role}
                      disabled={busy}
                      className="demo"
                      onClick={() => login({ email, password })}
                    >
                      <span>
                        <Icon size={20} />
                      </span>
                      {t(role)}
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  )
}

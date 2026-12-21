import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, Mail, LockKeyhole, UserRound, ArrowRight, Languages } from 'lucide-react'
import { Input, Button, Alert, Tabs } from './ui'
import { useApp } from './context'
import { http } from './http'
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
  const [portal, setPortal] = useState('patient')
  const [challenge, setChallenge] = useState(null)
  const [forgot, setForgot] = useState(false)
  const [visible, show] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  async function login(data) {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      if (register) {
        if (!challenge)
          setChallenge({
            ...(await http.post('/auth/register/code', { email: data.email })),
            email: data.email,
          })
        else await authenticate('register', { ...data, email: challenge.email })
      } else if (forgot) {
        if (!challenge)
          setChallenge({
            ...(await http.post('/auth/password/reset/code', { email: data.email })),
            email: data.email,
          })
        else {
          await http.post('/auth/password/reset', { ...data, email: challenge.email })
          setForgot(false)
          setChallenge(null)
          setNotice(
            t(
              'Password updated. Sign in with your new password.',
              'पासवर्ड बदल गया। नए पासवर्ड से साइन इन करें।',
            ),
          )
        }
      } else await authenticate('login', { ...data, portal })
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const title = register
    ? t('Create account', 'खाता बनाएँ')
    : forgot
      ? t('Reset password', 'पासवर्ड रीसेट करें')
      : t('Welcome back', 'फिर से स्वागत है')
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
              : forgot
                ? t(
                    'Enter your email and we will send a password reset code.',
                    'अपना ईमेल डालें, हम पासवर्ड रीसेट कोड भेजेंगे।',
                  )
                : t('Sign in to your CareNav account.', 'अपने CareNav खाते में साइन इन करें।')}
          </p>
          {!register && !forgot && (
            <div className="mb-5">
              <Tabs
                options={[
                  { value: 'patient', label: t('Patient', 'मरीज़') },
                  { value: 'hospital_admin', label: t('Hospital admin', 'अस्पताल एडमिन') },
                ]}
                value={portal}
                onChange={(value) => {
                  if (!busy) {
                    setPortal(value)
                    setChallenge(null)
                    setError('')
                    setNotice('')
                  }
                }}
              />
            </div>
          )}
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              login(Object.fromEntries(new FormData(e.currentTarget)))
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
            {challenge ? (
              <>
                <Alert>
                  {register
                    ? t(
                        'Check your email to finish registration. If already registered, sign in instead.',
                        'पंजीकरण पूरा करने के लिए ईमेल देखें। पहले से पंजीकृत हैं तो लॉग इन करें।',
                      )
                    : forgot
                      ? challenge.preview
                        ? t(
                            'Local preview only. Open %LOCALAPPDATA%\\.care-navigator\\mail\\latest.eml on this computer.',
                            'स्थानीय ईमेल पूर्वावलोकन के लिए .care-navigator/mail/latest.eml खोलें।',
                          )
                        : t(
                            'If the email is registered, check your inbox. The code expires in 5 minutes.',
                            'यदि ईमेल पंजीकृत है, तो इनबॉक्स देखें। कोड 5 मिनट में समाप्त होगा।',
                          )
                      : challenge.preview
                        ? t(
                            'Local preview only. Open %LOCALAPPDATA%\\.care-navigator\\mail\\latest.eml on this computer.',
                            'स्थानीय ईमेल पूर्वावलोकन के लिए .care-navigator/mail/latest.eml खोलें।',
                          )
                        : t(
                            'Check your email for the verification code. It expires in 5 minutes.',
                            'पुष्टि कोड के लिए अपना ईमेल देखें। यह 5 मिनट में समाप्त होगा।',
                          )}
                </Alert>
                <Input
                  label={t('Six-digit code', 'छह अंकों का कोड')}
                  name="code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  autoComplete="one-time-code"
                  required
                />
                <button
                  type="button"
                  onClick={() => {
                    setChallenge(null)
                    setError('')
                    setNotice('')
                  }}
                >
                  {t('Change email', 'ईमेल बदलें')}
                </button>
              </>
            ) : (
              <Input
                key="email"
                label={t('Email address', 'ईमेल पता')}
                name="email"
                type="email"
                icon={Mail}
                required
                placeholder={t('Enter your email', 'अपना ईमेल डालें')}
                autoComplete="email"
              />
            )}
            {(register || !forgot || challenge) && (
              <Input
                label={t('Password', 'पासवर्ड')}
                name="password"
                type={visible ? 'text' : 'password'}
                icon={LockKeyhole}
                minLength={8}
                autoComplete={register || forgot ? 'new-password' : 'current-password'}
                required
                placeholder={
                  register || forgot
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
            )}
            {notice && <Alert>{notice}</Alert>}
            {error && <Alert danger>{error}</Alert>}
            <Button type="submit" disabled={busy} className="mt-1">
              {busy
                ? t('loading')
                : register && challenge
                  ? t('Verify and register', 'पुष्टि करें और खाता बनाएँ')
                  : register
                    ? title
                    : forgot
                      ? challenge
                        ? t('Reset password', 'पासवर्ड रीसेट करें')
                        : t('Send reset code', 'रीसेट कोड भेजें')
                      : t('Sign in', 'साइन इन करें')}{' '}
              <ArrowRight size={20} />
            </Button>
          </form>
          {register ? (
            <p className="text-center text-[15px] mt-5">
              {t('Already registered?', 'पहले से खाता है?')}{' '}
              <Link className="font-bold text-brand hover:underline" to="/login">
                {t('Sign in', 'साइन इन करें')}
              </Link>
            </p>
          ) : forgot ? (
            <button
              className="font-bold text-brand hover:underline mt-5 w-full"
              type="button"
              onClick={() => {
                setForgot(false)
                setChallenge(null)
                setError('')
              }}
            >
              {t('Back to sign in', 'लॉगिन पर वापस जाएँ')}
            </button>
          ) : (
            <>
              <button
                className="font-bold text-brand hover:underline mt-4 w-full"
                type="button"
                onClick={() => {
                  setForgot(true)
                  setChallenge(null)
                  setError('')
                  setNotice('')
                }}
              >
                {t('Forgot password?', 'पासवर्ड भूल गए?')}
              </button>
              <p className="text-center text-[15px] mt-5">
                {t('New to CareNav?', 'CareNav पर नए हैं?')}{' '}
                <Link className="font-bold text-brand hover:underline" to="/register">
                  {t('Create account', 'खाता बनाएँ')}
                </Link>
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  )
}

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { http } from './http'
const Context = createContext(null)
export const useApp = () => useContext(Context)
export const useT = () => useApp().t
const en = {
  home: 'Home',
  logout: 'Sign out',
  denied: 'Not allowed',
  missing: 'Page unavailable',
  failed: 'Module failed to load',
  demo: 'CareNav is for general guidance. Use non-personal patient information only.',
  notice: 'For guidance only. This is not a diagnosis. Confirm with a doctor.',
  estimateNotice: 'Indicative estimate. Your final bill may vary.',
  loading: 'Loading…',
  patient: 'Patient',
  hospital_admin: 'Hospital admin',
  platform_admin: 'Platform admin',
  submit: 'Submit',
  cancel: 'Cancel',
  save: 'Save',
  city: 'City',
  procedure: 'Procedure',
  date: 'Date',
  status: 'Status',
  add: 'Add',
  none: 'Nothing here yet',
}
const hi = {
  home: 'होम',
  logout: 'साइन आउट',
  denied: 'अनुमति नहीं है',
  missing: 'पेज उपलब्ध नहीं है',
  failed: 'मॉड्यूल लोड नहीं हुआ',
  demo: 'CareNav सामान्य मार्गदर्शन के लिए है। केवल गैर-व्यक्तिगत जानकारी दें।',
  notice: 'केवल मार्गदर्शन के लिए। यह निदान नहीं है। डॉक्टर से पुष्टि करें।',
  estimateNotice: 'सांकेतिक अनुमान। अंतिम बिल अलग हो सकता है।',
  loading: 'लोड हो रहा है…',
  patient: 'मरीज़',
  hospital_admin: 'अस्पताल एडमिन',
  platform_admin: 'प्लेटफ़ॉर्म एडमिन',
  submit: 'जमा करें',
  cancel: 'रद्द करें',
  save: 'सहेजें',
  city: 'शहर',
  procedure: 'प्रक्रिया',
  date: 'तारीख',
  status: 'स्थिति',
  add: 'जोड़ें',
  none: 'अभी कुछ नहीं है',
}
export function Provider({ modules, children }) {
  const [lang, setLang] = useState(localStorage.getItem('lang') === 'hi' ? 'hi' : 'en')
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(import.meta.env.PROD || !!localStorage.getItem('token'))
  const [sessionError, setSessionError] = useState(false)
  const logout = useCallback(async (event) => {
    if (import.meta.env.PROD && event?.type === 'click') {
      try {
        await http.post('/auth/logout', {})
      } catch (err) {
        if (err.status !== 401) {
          window.alert('Sign out failed. Please retry.')
          return
        }
      }
    }
    localStorage.removeItem('token')
    setUser(null)
  }, [])
  useEffect(() => {
    window.addEventListener('session-expired', logout)
    if (import.meta.env.PROD || localStorage.getItem('token'))
      http
        .get('/auth/me')
        .then(setUser)
        .catch((err) => {
          if (err.status === 401) logout()
          else setSessionError(true)
        })
        .finally(() => setLoading(false))
    return () => window.removeEventListener('session-expired', logout)
  }, [logout])
  useEffect(() => {
    localStorage.setItem('lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  async function authenticate(action, credentials) {
    const session = await http.post('/auth/' + action, credentials)
    if (import.meta.env.DEV && session.token) localStorage.setItem('token', session.token)
    setUser(session.user)
  }
  const dict = Object.assign(
    {},
    lang === 'hi' ? hi : en,
    ...modules.map((m) => m.dictionary?.[lang]),
  )
  const t = (key, hindi) => dict[key] ?? (lang === 'hi' ? hindi : null) ?? key
  return (
    <Context.Provider
      value={{ t, lang, setLang, modules, user, loading, sessionError, logout, authenticate }}
    >
      {children}
    </Context.Provider>
  )
}

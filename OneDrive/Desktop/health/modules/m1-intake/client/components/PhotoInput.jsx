import { useEffect, useRef, useState } from 'react'
import { useT } from '@base/context'
import { http, useMocks } from '@base/http'
import { Button, Alert } from '@base/ui'
export default function PhotoInput({ photo, onChange, onBusy, screen, problem, disabled }) {
  const t = useT()
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [consent, agree] = useState(false),
    [result, setResult] = useState(null)
  const version = useRef(0),
    alive = useRef(true)
  const [available, setAvailable] = useState(null)
  const mock = useMocks()
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  useEffect(() => {
    if (!photo) return
    if (mock) {
      setAvailable(false)
      return
    }
    let cancelled = false
    http
      .get('/intake/capabilities')
      .then((info) => {
        if (!cancelled) setAvailable(info.photo === true)
      })
      .catch(() => {
        if (!cancelled) setAvailable(false)
      })
    return () => {
      cancelled = true
    }
  }, [photo, mock])
  async function load(e) {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    setAvailable(null)
    const n = ++version.current
    setError('')
    setResult(null)
    agree(false)
    onChange('')
    setBusy(true)
    onBusy(true)
    try {
      if (
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
        file.size > 8 * 1024 * 1024
      )
        throw Error(t('Choose a JPEG, PNG or WebP up to 8 MB.', '8 MB तक JPEG, PNG या WebP चुनें।'))
      const bitmap = await createImageBitmap(file)
      try {
        const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(bitmap.width * scale)
        canvas.height = Math.round(bitmap.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        let data = canvas.toDataURL('image/jpeg', 0.75)
        if (data.length > 330000) data = canvas.toDataURL('image/jpeg', 0.4)
        if (data.length > 330000) throw Error(t('Choose a smaller photo.', 'छोटी फोटो चुनें।'))
        if (alive.current && n === version.current) onChange(data)
      } finally {
        bitmap.close()
      }
    } catch (e) {
      if (alive.current)
        setError(
          e instanceof DOMException
            ? t('Cannot read this photo. Try another image.', 'फोटो पढ़ नहीं सके। दूसरी फोटो चुनें।')
            : e.message,
        )
    } finally {
      if (alive.current) {
        setBusy(false)
        onBusy(false)
      }
    }
  }
  async function review() {
    if (disabled || !available || !consent || screen(problem)) return
    const n = version.current
    setError('')
    setBusy(true)
    onBusy(true)
    setResult(null)
    try {
      const r = await http.post('/intake/photo-review', { photo, consent: true, text: problem })
      if (alive.current && n === version.current) setResult(r)
    } catch (e) {
      if (alive.current) setError(e.message)
    } finally {
      if (alive.current) {
        setBusy(false)
        onBusy(false)
      }
    }
  }
  return (
    <div className="stack">
      <p>
        {t(
          'Add a non-intimate affected-area photo. Avoid faces, identifying details and private body areas.',
          'प्रभावित बाहरी हिस्से की फोटो जोड़ें। चेहरा, पहचान और निजी अंग शामिल न करें।',
        )}
      </p>
      <label>
        {t('Choose affected-area photo', 'प्रभावित हिस्से की फोटो चुनें')}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy || disabled}
          onChange={load}
        />
      </label>
      {photo && (
        <>
          <img
            src={photo}
            alt={t('Selected affected-area photo', 'चुनी गई फोटो')}
            className="max-h-64 object-contain rounded-xl"
          />
          <p>
            {t(
              'This photo is encrypted when you save the case. It stays private to your account.',
              'केस सहेजने पर फोटो एन्क्रिप्ट होगी और आपके खाते में निजी रहेगी।',
            )}
          </p>
          <Button
            variant="secondary"
            disabled={busy || disabled}
            onClick={() => {
              version.current++
              onChange('')
              setError('')
              setResult(null)
              agree(false)
            }}
          >
            {t('Remove photo', 'फोटो हटाएँ')}
          </Button>
          {available === false && (
            <p>
              {t(
                'Photo description is unavailable. You can still save the photo privately.',
                'फोटो का विवरण उपलब्ध नहीं है। आप फोटो निजी रूप से सहेज सकते हैं।',
              )}
            </p>
          )}
          {available && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={consent}
                  disabled={busy}
                  onChange={(e) => agree(e.target.checked)}
                />{' '}
                {t(
                  'Send this photo to Groq for a description of visible features.',
                  'दिखने वाले संकेतों का वर्णन पाने के लिए फोटो Groq को भेजें।',
                )}
              </label>
              <Button disabled={busy || disabled || !consent} onClick={review}>
                {busy
                  ? t('Working…', 'प्रक्रिया जारी…')
                  : t('Describe visible features', 'दिखने वाले संकेत देखें')}
              </Button>
            </>
          )}
        </>
      )}
      {result && (
        <div role="status">
          <p>
            {result.quality === 'unclear'
              ? t('The image could not be assessed.', 'फोटो का आकलन नहीं हो सका।')
              : t('Possible visible features', 'संभावित दृश्य संकेत')}
          </p>
          {result.quality === 'clear' &&
            ['redness', 'swelling', 'skinBreak'].map((key, i) => (
              <p key={key}>
                {[t('Redness', 'लालिमा'), t('Swelling', 'सूजन'), t('Skin break', 'त्वचा में कटाव')][i]}{' '}
                ·{' '}
                {result[key] === 'visible'
                  ? t('May be visible', 'दिख सकता है')
                  : t('Uncertain', 'अनिश्चित')}
              </p>
            ))}
        </div>
      )}
      <p>
        {t(
          'A photo cannot establish a diagnosis or rule out an emergency. Confirm with a doctor.',
          'फोटो से निदान या आपातस्थिति को खारिज नहीं किया जा सकता। डॉक्टर से पुष्टि करें।',
        )}
      </p>
      {error && <Alert danger>{error}</Alert>}
    </div>
  )
}

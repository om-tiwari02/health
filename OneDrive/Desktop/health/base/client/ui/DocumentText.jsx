import { useState } from 'react'
import { FileUpload, Textarea, Alert, Loader } from './index'
import { useT } from '../context'
export default function DocumentText({ name, label, required = false, onText }) {
  const t = useT()
  const [text, set] = useState('')
  const [busy, wait] = useState(false)
  const [error, show] = useState('')
  async function load(e) {
    const file = e.target.files[0]
    if (!file) return
    wait(true)
    show('')
    set('')
    onText?.('')
    try {
      const { readDocument } = await import('../readDocument')
      const value = (await readDocument(file)).trim()
      if (!value) throw Error('No readable text found. Enter text manually.')
      set(value.slice(0, 6000))
      if (value.length > 6000)
        show('Only the first 6,000 characters are shown. Check the text before continuing.')
      onText?.(value)
    } catch (err) {
      show(err.message)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="stack">
      <FileUpload
        disabled={busy}
        label={label}
        onChange={load}
        accept="image/png,image/jpeg,image/webp,application/pdf"
      />
      <p className="text-sm">
        {t(
          'Read locally • up to 8 MB or 5 PDF pages. Check extracted text before submitting.',
          'स्थानीय जाँच • 8 MB या 5 पेज तक। जमा करने से पहले टेक्स्ट जाँचें।',
        )}
      </p>
      {busy && <Loader />}
      {error && <Alert danger>{error}</Alert>}
      <Textarea
        name={name}
        label={t('Review or paste text', 'टेक्स्ट जाँचें या चिपकाएँ')}
        maxLength={6000}
        value={text}
        required={required}
        onChange={(e) => {
          set(e.target.value)
          onText?.(e.target.value)
        }}
      />
      {busy && (
        <input
          className="sr-only"
          required
          value=""
          onChange={() => {}}
          aria-label="Reading document"
        />
      )}
    </div>
  )
}

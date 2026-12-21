import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context'
import { Button, Alert, Select } from './index'
export default function VoiceInput({ onText, onActiveChange, disabled }) {
  const { lang, t } = useApp()
  const [language, setLanguage] = useState(lang === 'hi' ? 'hi-IN' : 'en-IN')
  const [consent, agree] = useState(false),
    [active, setActive] = useState(false),
    [error, setError] = useState('')
  const recognition = useRef(null),
    timer = useRef(null),
    callback = useRef(onText)
  callback.current = onText
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      if (recognition.current) {
        recognition.current.onresult = null
        recognition.current.onend = null
        recognition.current.onerror = null
        recognition.current.abort()
      }
    },
    [],
  )
  const Supported = window.SpeechRecognition || window.webkitSpeechRecognition
  function start() {
    setError('')
    try {
      const r = new Supported()
      recognition.current = r
      r.lang = language
      r.interimResults = false
      r.continuous = true
      r.onresult = (e) => {
        if (recognition.current !== r) return
        const parts = []
        for (let i = e.resultIndex; i < e.results.length; i++)
          if (e.results[i].isFinal) parts.push(e.results[i][0].transcript.trim())
        const text = parts.join(' ').trim()
        if (text && callback.current(text) === false) {
          setError(
            t(
              'Text limit reached. Shorten your message and repeat the last part.',
              'लिखने की सीमा पूरी हुई। संदेश छोटा करें और आखिरी हिस्सा फिर से बोलें।',
            ),
          )
          r.stop()
        }
      }
      r.onend = () => {
        if (recognition.current !== r) return
        recognition.current = null
        clearTimeout(timer.current)
        setActive(false)
        onActiveChange(false)
      }
      r.onerror = () => {
        if (recognition.current !== r) return
        r.onend()
        setError(
          t(
            'Could not transcribe. Check microphone permission and connection, or type below.',
            'आवाज़ लिख नहीं सके। माइक्रोफोन की अनुमति और इंटरनेट जाँचें या नीचे लिखें।',
          ),
        )
      }
      r.start()
      setActive(true)
      onActiveChange(true)
      timer.current = setTimeout(() => r.stop(), 60000)
    } catch {
      recognition.current = null
      setError(
        t('Voice input unavailable. You can type below.', 'आवाज़ उपलब्ध नहीं है। नीचे लिख सकते हैं।'),
      )
    }
  }
  return (
    <div className="stack rounded-xl bg-slate-50 p-3">
      <p>
        {t(
          'Speak your concern, then check the text below.',
          'अपनी समस्या बोलें और नीचे लिखा टेक्स्ट जाँचें।',
        )}
      </p>
      {Supported ? (
        <>
          <Select
            label={t('Spoken language', 'बोलने की भाषा')}
            value={language}
            disabled={active}
            onChange={(e) => setLanguage(e.target.value)}
            options={[
              { value: 'hi-IN', label: 'हिन्दी' },
              { value: 'en-IN', label: 'English (India)' },
            ]}
          />
          <label>
            <input
              type="checkbox"
              checked={consent}
              disabled={active}
              onChange={(e) => agree(e.target.checked)}
            />{' '}
            {t(
              'Allow my browser’s speech service to process my voice. Audio may leave this device.',
              'मेरे ब्राउज़र की आवाज़ सेवा को अनुमति है। आवाज़ इस डिवाइस से बाहर भेजी जा सकती है।',
            )}
          </label>
          <Button
            disabled={!consent || (disabled && !active)}
            onClick={() => (active ? recognition.current?.stop() : start())}
          >
            {active ? t('Stop microphone', 'माइक्रोफोन बंद करें') : t('Start voice input', 'बोलकर लिखें')}
          </Button>
          <p role="status">
            {active ? t('Listening • stops after 60 seconds', 'सुन रहे हैं • 60 सेकंड में बंद होगा') : ''}
          </p>
        </>
      ) : (
        <p>
          {t(
            'Voice input is unavailable in this browser. Try your keyboard microphone or type.',
            'इस ब्राउज़र में आवाज़ उपलब्ध नहीं है। कीबोर्ड का माइक्रोफोन इस्तेमाल करें या लिखें।',
          )}
        </p>
      )}
      {error && <Alert danger>{error}</Alert>}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { http } from '@base/http'
import { useT } from '@base/context'
import { Tabs } from '@base/ui'

export default function ProviderTabs({ value, onChange, report = false }) {
  const t = useT()
  const localName = report ? 'Vaidya AI' : 'Arogya AI'
  const [status, set] = useState('checking')
  const [attempt, retry] = useState(0)
  useEffect(() => {
    let current = true
    set('checking')
    http
      .get('/intake/capabilities')
      .then((info) => {
        if (current) set(info.groq ? 'ready' : 'off')
      })
      .catch(() => {
        if (current) set('error')
      })
    return () => {
      current = false
    }
  }, [attempt])
  const local = report
    ? t(
        'Your browser uses built-in rules to highlight flagged results and explain common test terms. Report text stays on this device.',
        'ब्राउज़र तय नियमों से चिह्नित नतीजे और कुछ जाँचों का मतलब दिखाता है। रिपोर्ट का टेक्स्ट इसी डिवाइस पर रहता है।',
      )
    : t(
        'Ask about symptoms, medicine prices or treatment costs. Arogya AI uses built-in rules and sends no messages to external AI.',
        'लक्षण, दवा के दाम या इलाज के खर्च के बारे में पूछें। Arogya AI तय नियमों से जवाब देता है। संदेश बाहरी AI को नहीं भेजा जाता।',
      )
  return (
    <div className="stack">
      <Tabs
        value={value}
        onChange={(choice) => {
          if (choice === 'groq' && status !== 'ready') retry((n) => n + 1)
          else onChange(choice)
        }}
        options={[
          { value: 'sample', label: localName },
          { value: 'groq', label: 'Seva AI' },
        ]}
      />
      {status !== 'ready' && (
        <p role="status" className="text-sm">
          {status === 'checking'
            ? t('Checking Seva AI…', 'Seva AI की उपलब्धता जाँच रहे हैं…')
            : status === 'off'
              ? t('Seva AI is off on this server. ', 'इस सर्वर पर Seva AI बंद है। ')
              : t('Could not check Seva AI. ', 'Seva AI की उपलब्धता जाँच नहीं सके। ')}
          {status !== 'checking' && (
            <button type="button" className="underline" onClick={() => retry((n) => n + 1)}>
              {t('Check again', 'फिर जाँचें')}
            </button>
          )}
        </p>
      )}
      {value !== 'groq' ? (
        <p className="text-sm text-teal-900">{local}</p>
      ) : (
        <p className="text-sm">
          {report
            ? t(
                'Seva AI selects up to six results from a medical report. Only the reviewed text goes to Groq.',
                'Seva AI मेडिकल रिपोर्ट से छह तक नतीजे चुनता है। केवल जाँचा हुआ टेक्स्ट Groq को भेजा जाएगा।',
              )
            : t(
                'Seva AI uses context to identify your healthcare question. Groq receives this message and up to three previous Seva AI exchanges.',
                'Seva AI पिछले सवालों की मदद से स्वास्थ्य संबंधी बात समझता है। आपका संदेश और Seva AI के साथ पिछले तीन सवाल-जवाब तक Groq को भेजे जाएँगे।',
              )}{' '}
          {t(
            'Use non-personal examples only. Leave out identifying details.',
            'केवल गैर-व्यक्तिगत उदाहरण दें। पहचान की जानकारी न लिखें।',
          )}
        </p>
      )}
    </div>
  )
}

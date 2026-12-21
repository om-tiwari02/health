import { useEffect, useState } from 'react'
import { http } from '@base/http'
import { useT } from '@base/context'
import { Tabs } from '@base/ui'

export default function ProviderTabs({ value, onChange, report = false }) {
  const t = useT()
  const localName = report ? 'Vaidya AI' : 'Arogya AI'
  const [available, set] = useState(false)
  useEffect(() => {
    http
      .get('/intake/capabilities')
      .then((info) => set(info.groq))
      .catch(() => set(false))
  }, [])
  const local = report
    ? t(
        'Your browser uses built-in rules to highlight flagged results and explain common test terms. Report text stays on this device.',
        'ब्राउज़र तय नियमों से चिह्नित नतीजे और कुछ जाँचों का मतलब दिखाता है। रिपोर्ट का टेक्स्ट इसी डिवाइस पर रहता है।',
      )
    : t(
        'The app server uses keywords in your current message to suggest a department. No message is sent to external AI.',
        'ऐप का सर्वर आपके इस संदेश के शब्दों से विभाग सुझाता है। संदेश किसी बाहरी AI को नहीं भेजा जाता।',
      )
  return (
    <div className="stack">
      {available ? (
        <Tabs
          value={value}
          onChange={onChange}
          options={[
            { value: 'sample', label: localName },
            { value: 'groq', label: 'Seva AI' },
          ]}
        />
      ) : (
        <strong>{localName}</strong>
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
                'Seva AI suggests a department for health concerns only. Groq receives this message and up to three previous exchanges.',
                'Seva AI केवल स्वास्थ्य संबंधी समस्याओं के लिए विभाग सुझाता है। आपका संदेश और पिछले तीन सवाल-जवाब तक Groq को भेजे जाएँगे।',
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

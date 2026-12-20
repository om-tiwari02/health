import { useT } from '@base/context'
import { Tabs } from '@base/ui'

export default function ProviderTabs({ value, onChange, report = false }) {
  const t = useT()
  return (
    <div className="stack">
      <Tabs
        value={value}
        onChange={onChange}
        options={[
          { value: 'sample', label: t('Sample', 'नमूना') },
          { value: 'groq', label: 'Groq AI' },
        ]}
      />
      {value === 'groq' && (
        <p className="text-sm">
          {report
            ? t('Groq receives the pasted text.', 'लिखा हुआ टेक्स्ट Groq को भेजा जाएगा।')
            : t(
                'Groq receives your message and up to three previous exchanges.',
                'आपका संदेश और पिछले तीन सवाल-जवाब Groq को भेजे जाएँगे।',
              )}{' '}
          {t(
            'Use fictional examples only. Leave out personal details.',
            'केवल काल्पनिक उदाहरण दें। निजी जानकारी न लिखें।',
          )}
        </p>
      )}
    </div>
  )
}

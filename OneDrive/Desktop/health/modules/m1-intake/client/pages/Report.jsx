import { useState } from 'react'
import { useApp } from '@base/context'
import ProviderTabs from '../components/ProviderTabs'
import {
  Card,
  Button,
  PageHeader,
  FileUpload,
  Textarea,
  DisclaimerBanner,
  formData,
  useAction,
} from '@base/ui'
import { useApi } from '../api'
// TODO(M1): Show extracted values and source pages.
export default function Report() {
  const { t } = useApp()
  const [provider, choose] = useState('sample')
  return (
    <>
      <PageHeader title={t('intakeReport')} />
      <DisclaimerBanner />
      <ProviderTabs value={provider} onChange={choose} report />
      <Summary key={provider} provider={provider} />
    </>
  )
}
function Summary({ provider }) {
  const live = provider === 'groq'
  const { t, lang } = useApp(),
    api = useApi(),
    { run, feedback, result, busy } = useAction()
  return (
    <>
      <Card>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const data = formData(e)
            run(() => api.report({ ...data, language: lang, provider }))
          }}
        >
          {live ? (
            <Textarea
              required
              maxLength={6000}
              rows={7}
              name="text"
              label={t('Paste fictional report text', 'काल्पनिक रिपोर्ट का टेक्स्ट डालें')}
            />
          ) : (
            <FileUpload
              required
              name="report"
              label={t('Sample report only • PDF or image', 'केवल नमूना रिपोर्ट • PDF या फोटो')}
            />
          )}
          <Button type="submit" disabled={busy}>
            {live
              ? t('Summarize with Groq', 'Groq से सारांश बनाएँ')
              : t('Show sample summary', 'नमूना सारांश देखें')}
          </Button>
        </form>
      </Card>
      {feedback}
      {result && (
        <Card className="stack">
          {!live && (
            <>
              <h2>{t('Sample OCR text', 'नमूना OCR टेक्स्ट')}</h2>
              <p>{result.text}</p>
            </>
          )}
          <h2>{t('intakeReport')}</h2>
          <p className="whitespace-pre-wrap break-words">{result.reply ?? result[lang]}</p>
        </Card>
      )}
    </>
  )
}

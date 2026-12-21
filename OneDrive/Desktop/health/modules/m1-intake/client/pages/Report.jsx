import { useSafety } from '../components/useSafety'
import { reportReply } from '../../../../base/shared/guidance'
import { useState } from 'react'
import { useApp } from '@base/context'
import { Card, Button, PageHeader, DisclaimerBanner, formData, useAction } from '@base/ui'
import DocumentText from '@base/ui/DocumentText'
import ProviderTabs from '../components/ProviderTabs'
import { useApi } from '../api'
export default function Report() {
  const screen = useSafety()
  const { t, lang } = useApp(),
    api = useApi(),
    [provider, choose] = useState('sample'),
    { run, feedback, result, busy } = useAction()
  return (
    <>
      <PageHeader title={t('intakeReport')} />
      <DisclaimerBanner />
      <Card>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const { text, consent } = formData(e)
            if (screen(text)) return
            run(
              () =>
                provider === 'groq'
                  ? api.report({ text, language: lang, provider, consent: !!consent })
                  : {
                      reply: reportReply(text, lang),
                      local: true,
                    },
              (answer) => {
                if (answer.urgency === 'emergency') screen.redirect()
              },
            )
          }}
        >
          <DocumentText
            onText={screen}
            name="text"
            label={
              import.meta.env.PROD
                ? t('Choose a report without identifying details', 'पहचान रहित रिपोर्ट चुनें')
                : t('Choose a report without identifying details', 'पहचान रहित रिपोर्ट चुनें')
            }
            required
          />
          <ProviderTabs value={provider} onChange={choose} report />
          {provider === 'groq' && (
            <label>
              <input type="checkbox" name="consent" required />{' '}
              {t(
                'I agree to share reviewed text with Groq for Seva AI.',
                'मैं Seva AI के लिए जाँचा हुआ टेक्स्ट Groq को भेजने की सहमति देता हूँ।',
              )}
            </label>
          )}
          <Button type="submit" disabled={busy}>
            {provider === 'groq'
              ? t('Summarize with Seva AI', 'Seva AI से सारांश बनाएँ')
              : t('Summarize with Vaidya AI', 'Vaidya AI से सारांश बनाएँ')}
          </Button>
        </form>
      </Card>
      {feedback}
      {result && !!result.local === (provider === 'sample') && (
        <Card className="stack">
          <h2>
            {result.local ? 'Vaidya AI' : 'Seva AI'} · {t('intakeReport')}
          </h2>
          <p className="whitespace-pre-wrap break-words">{result.reply}</p>
          <small>{t('notice')}</small>
          {!result.declined && (
            <>
              <a
                className="underline text-teal-800"
                href="https://medlineplus.gov/lab-tests/complete-blood-count-cbc/"
              >
                MedlinePlus • CBC
              </a>
              <a
                className="underline text-teal-800"
                href="https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/"
              >
                MedlinePlus • {t('Reference ranges', 'रिपोर्ट की सीमाएँ')}
              </a>
            </>
          )}
        </Card>
      )}
    </>
  )
}

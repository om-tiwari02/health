import { useSafety } from '../components/useSafety'
import { injuryRisk } from '../../../../base/shared/injury'
import { reportReply, labDefinitions } from '../../../../base/shared/guidance'
import { useState } from 'react'
import { useApp } from '@base/context'
import { Card, Button, Input, PageHeader, DisclaimerBanner, formData, useAction } from '@base/ui'
import DocumentText from '@base/ui/DocumentText'
import { commonExplanations, findTerms, publicTests, sourceFor } from '../../terms'
import { useApi } from '../api'
export default function Report() {
  const screen = useSafety()
  const { t, lang } = useApp(),
    api = useApi(),
    [edited, edit] = useState(false),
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
            const { text, question } = formData(e)
            if (busy || screen(text, question)) return
            if (injuryRisk(text) || injuryRisk(question)) return screen.redirect()
            edit(false)
            run(async () => {
              const focus = question?.trim() || ''
              const flagsOnly =
                /\b(high|low|flagged|abnormal|out of range)\b|ज़्यादा|ज्यादा|असामान्य|सीमा से|कम है/i.test(
                  focus,
                )
              const marked = text
                .split('\n')
                .filter((line) =>
                  /\b(high|low|flagged|abnormal)\b|↑|↓|अधिक|असामान्य|कम है/i.test(line),
                )
              const excerpt = flagsOnly ? marked.join('\n') : text
              const terms = [...new Set([...findTerms(focus), ...findTerms(excerpt)])].slice(0, 4)
              const local = [
                ...commonExplanations(focus + '\n' + excerpt, lang),
                ...labDefinitions(focus, lang).filter(
                  (item) => !labDefinitions(excerpt, lang).includes(item),
                ),
              ]
              const reply =
                flagsOnly && !marked.length
                  ? t(
                      'No explicit High or Low flags were found. This does not establish normal results. Check the printed ranges with a doctor.',
                      'High या Low का स्पष्ट चिह्न नहीं मिला। इससे नतीजे सामान्य होने की पुष्टि नहीं होती। डॉक्टर से रिपोर्ट की सीमाएँ जाँचें।',
                    )
                  : reportReply(excerpt, lang, undefined, local.length > 0 || terms.length > 0)
              let info = []
              if (terms.length && !api.mock) {
                try {
                  info = (await api.report({ terms, language: lang })).terms || []
                } catch {
                  // Preserve the local highlights if the glossary is temporarily unavailable.
                }
              }
              return { reply, local, terms, info }
            })
          }}
        >
          <DocumentText
            onText={(value) => {
              edit(true)
              screen(value)
            }}
            name="text"
            label={t('Choose a report without identifying details', 'पहचान रहित रिपोर्ट चुनें')}
            required
          />
          <p className="font-semibold">Vaidya AI</p>
          <Input
            name="question"
            maxLength={180}
            label={t('What would you like to understand? (optional)', 'क्या समझना चाहते हैं? (वैकल्पिक)')}
            placeholder={t('Show flagged results or explain MCV', 'High या Low दिखाएँ या MCV समझाएँ')}
            onChange={(event) => {
              edit(true)
              screen(event.target.value)
            }}
          />
          <p className="text-sm">
            {t(
              'Your file and results stay on this device. For unfamiliar terms, the app asks Groq for a general explanation using only standard medical names.',
              'फ़ाइल और नतीजे इसी डिवाइस पर रहते हैं। अपरिचित शब्दों का अर्थ पूछने के लिए ऐप Groq को केवल मानक मेडिकल नाम भेजता है।',
            )}
          </p>
          <Button type="submit" disabled={busy}>
            {t('Summarize with Vaidya AI', 'Vaidya AI से सारांश बनाएँ')}
          </Button>
        </form>
      </Card>
      {feedback}
      {result && !edited && (
        <Card className="stack">
          <h2>Vaidya AI · {t('intakeReport')}</h2>
          <p className="whitespace-pre-wrap break-words">{result.reply}</p>
          {result.local.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {result.terms.map((id) => {
            const info = result.info.find((term) => term.id === id)
            return (
              <div key={id} className="rounded-xl bg-teal-50 p-3">
                <strong>{publicTests[id]}</strong>
                <p>
                  {info?.meaning ||
                    t(
                      'An explanation is unavailable. Confirm this term with a clinician.',
                      'अर्थ उपलब्ध नहीं है। डॉक्टर से इस शब्द की पुष्टि करें।',
                    )}
                </p>
                {sourceFor(id) && (
                  <a href={sourceFor(id)} className="underline" target="_blank" rel="noreferrer">
                    MedlinePlus ↗
                  </a>
                )}
              </div>
            )
          })}
          <small>{t('notice')}</small>
          <a
            className="underline"
            href="https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/"
          >
            MedlinePlus · {t('Reference ranges', 'रिपोर्ट की सीमाएँ')}
          </a>
        </Card>
      )}
    </>
  )
}

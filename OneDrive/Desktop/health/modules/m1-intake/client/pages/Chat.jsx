import VoiceInput from '@base/ui/VoiceInput'
import { useConcern } from '../components/useConcern'
import { useState } from 'react'
import { useApp } from '@base/context'
import { Card, Button, PageHeader, Input, DisclaimerBanner, useAction } from '@base/ui'
import { useApi } from '../api'
import { Language } from '@base/Auth'
import { Link } from 'react-router-dom'
import { injuryRisk, injuryText } from '../../../../base/shared/injury'

const actions = {
  case: ['/intake/form', 'Start a case', 'केस बनाएँ'],
  medicine: ['/intake/generic', 'Compare medicine prices', 'दवा के दाम देखें'],
  scheme: ['/intake/eligibility', 'Check schemes', 'योजनाएँ देखें'],
  report: ['/intake/report', 'Review a report', 'रिपोर्ट समझें'],
}
export default function Chat() {
  const { t } = useApp()
  return (
    <>
      <PageHeader title={t('intakeChat')}>
        <Language />
      </PageHeader>
      <DisclaimerBanner />
      <p className="font-bold">Arogya AI</p>
      <p className="text-sm">
        {t(
          'Ask about symptoms, appointments, medicine prices or reports. For unfamiliar topics, the app can ask Groq a general question using standard medical terms only.',
          'लक्षण, अपॉइंटमेंट, दवा के दाम या रिपोर्ट के बारे में पूछें। ज़रूरत पर ऐप केवल मानक मेडिकल शब्दों से Groq से सामान्य सवाल पूछ सकता है।',
        )}
      </p>
      <Conversation />
    </>
  )
}
function Conversation() {
  const [messages, set] = useState([])
  const { t, lang } = useApp(),
    api = useApi(),
    { run, feedback, busy } = useAction()
  const { screen, text, change, listening, voice } = useConcern(1000)
  const urgent = injuryRisk(text) === 'urgent'
  return (
    <>
      <Card className="stack">
        <div className="stack min-h-48" aria-live="polite">
          <p className="rounded-2xl bg-teal-50 self-start p-4">
            {t('Hello! What would you like help with?', 'नमस्ते! आपको किस बारे में मदद चाहिए?')}
          </p>
          {messages.map((m, i) => (
            <div key={i} className="stack">
              <div className="bg-brand rounded-2xl p-4 self-end text-white max-w-[90%] break-words">
                {m.text}
              </div>
              <div
                className={
                  'rounded-2xl self-start p-4 break-words max-w-full whitespace-pre-wrap ' +
                  (m.answer.urgency === 'urgent' ? 'bg-red-50 text-red-950' : 'bg-teal-50')
                }
              >
                <p>{m.answer.reply ?? m.answer[lang]}</p>
                {m.answer.urgency === 'urgent' && <UrgentLinks />}
                <div className="flex flex-wrap gap-4 text-sm mt-2">
                  {actions[m.answer.action] && (
                    <Link className="font-semibold underline" to={actions[m.answer.action][0]}>
                      {t(...actions[m.answer.action].slice(1))}
                    </Link>
                  )}
                  {m.answer.source && (
                    <a
                      className="underline"
                      href={m.answer.source}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t('Source', 'स्रोत')} ↗
                    </a>
                  )}
                </div>
                <small className="block mt-2">{t('notice')}</small>
              </div>
            </div>
          ))}
        </div>
        {feedback}
        {urgent && (
          <section
            role="alert"
            className="rounded-xl bg-red-50 text-red-950 p-4 whitespace-pre-line"
          >
            {injuryText[lang]}
            <UrgentLinks />
          </section>
        )}
        <VoiceInput {...voice} disabled={busy} />
        <form
          id="chat"
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (screen(text) || busy || listening || !text.trim()) return
            if (urgent) {
              set([...messages, { text, answer: { urgency: 'urgent', reply: injuryText[lang] } }])
              change('')
              return
            }
            const history = messages
              .filter((m) => !m.answer.declined)
              .slice(-1)
              .map((m) => ({
                text: m.text,
              }))
            run(
              () => api.chat({ text, language: lang, history }),
              (answer) => {
                if (answer.urgency === 'emergency') return screen.redirect()
                set([...messages, { text, answer }])
                change('')
              },
            )
          }}
        >
          <div className="flex-1">
            <Input
              name="text"
              value={text}
              onChange={(e) => change(e.target.value)}
              maxLength={1000}
              disabled={busy}
              required
              aria-label="Message"
              placeholder={t('Type a message', 'संदेश लिखें')}
            />
          </div>
          <Button type="submit" disabled={busy || listening || !text.trim()}>
            {t('Send', 'भेजें')}
          </Button>
        </form>
      </Card>
      <div className="row">
        <Button to="/intake/form">{t('intakeIntake')}</Button>
        <Button variant="secondary" to="/intake/emergency">
          {t('intakeEmergency')}
        </Button>
      </div>
    </>
  )
}

function UrgentLinks() {
  const { t } = useApp()
  return (
    <div className="row mt-3">
      <a className="rounded-xl bg-red-800 text-white font-bold px-4 py-3" href="tel:112">
        {t('Call 112', '112 पर कॉल करें')}
      </a>
      <Link className="underline font-semibold" to="/intake/emergency">
        {t('Emergency care nearby', 'नज़दीकी इमरजेंसी सेवा')}
      </Link>
    </div>
  )
}

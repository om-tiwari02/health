import { useState } from 'react'
import { useApp } from '@base/context'
import { Card, Button, PageHeader, Input, DisclaimerBanner, formData, useAction } from '@base/ui'
import { useApi } from '../api'
// TODO(M1): Connect multilingual guidance and urgency screening.
import { Language } from '@base/Auth'
export default function Chat() {
  const { t, lang } = useApp(),
    api = useApi(),
    { run, feedback, busy } = useAction()
  const [messages, set] = useState([])
  return (
    <>
      <PageHeader title={t('intakeChat')}>
        <Language />
      </PageHeader>
      <DisclaimerBanner />
      <Card className="stack">
        <div className="stack min-h-48">
          <p className="rounded-2xl bg-teal-50 self-start p-4">
            {t('Hello! What would you like help with?', 'नमस्ते! आपको किस बारे में मदद चाहिए?')}
          </p>
          {messages.map((m, i) => (
            <div key={i} className="stack">
              <div className="bg-brand rounded-2xl p-4 self-end text-white max-w-[90%] break-words">
                {m.text}
              </div>
              <div className="rounded-2xl bg-teal-50 self-start p-4">
                {m.reply[lang]} <small>{t('notice')}</small>
              </div>
            </div>
          ))}
        </div>
        {feedback}
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const { text } = formData(e)
            e.currentTarget.reset()
            run(
              () => api.chat({ text, language: lang }),
              (reply) => set([...messages, { text, reply }]),
            )
          }}
        >
          <div className="flex-1">
            <Input
              name="text"
              required
              aria-label="Message"
              placeholder={t('Type a message', 'संदेश लिखें')}
            />
          </div>
          <Button type="submit" disabled={busy}>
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

import { useState } from 'react'
import { http } from '@base/http'
import { useT, useApp } from '@base/context'
import {
  Card,
  Button,
  PageHeader,
  Input,
  Textarea,
  Modal,
  Toast,
  Alert,
  Resource,
  formData,
  useAction,
} from '@base/ui'
import { useApi } from '../api'
export default function Profile() {
  const t = useT(),
    api = useApi(),
    [confirm, set] = useState(false),
    { run, result, feedback } = useAction()
  const { logout } = useApp()
  const [erase, warn] = useState(false)
  const del = t('Delete health profile', 'स्वास्थ्य प्रोफ़ाइल हटाएँ')
  return (
    <>
      <PageHeader title={t('careProfile')} />
      {result?.deleted ? (
        <Toast>{t('Health profile cleared.', 'प्रोफ़ाइल हटा दी गई।')}</Toast>
      ) : (
        <Resource load={() => api.profile()}>
          {(p) => (
            <Card>
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault()
                  const data = formData(e)
                  run(() => api.save({ ...data, consentGiven: !!data.consentGiven }))
                }}
              >
                <div className="two">
                  <Input label={t('Age', 'आयु')} type="number" name="age" defaultValue={p.age} />
                  <Input label={t('city')} name="city" defaultValue={p.city} />
                </div>
                <Textarea
                  label={t('Allergies', 'एलर्जी')}
                  name="allergies"
                  defaultValue={p.allergies}
                />
                <label className="row">
                  <input
                    type="checkbox"
                    role="switch"
                    className="w-6 h-6"
                    name="consentGiven"
                    defaultChecked={p.consentGiven}
                  />
                  {t(
                    'I consent to saving my health profile for care planning.',
                    'मैं देखभाल योजना के लिए अपनी स्वास्थ्य जानकारी सहेजने की सहमति देता हूँ।',
                  )}
                </label>
                <Alert>
                  {t(
                    'Saving without consent removes the stored health profile. Cases and bookings remain separate.',
                    'सहमति के बिना सहेजने से प्रोफ़ाइल हटेगी। केस और बुकिंग अलग रहेंगे।',
                  )}
                </Alert>
                <div className="row">
                  <Button type="submit">{t('save')}</Button>
                  <Button variant="danger" onClick={() => set(true)}>
                    {del}
                  </Button>
                </div>
                {result && <Toast>{t('Health profile updated', 'नमूना प्रोफ़ाइल बदली गई')}</Toast>}
              </form>
            </Card>
          )}
        </Resource>
      )}
      {!api.mock && (
        <Card className="stack">
          <h2>{t('Delete all my data', 'मेरा सारा डेटा हटाएँ')}</h2>
          <p>
            {t(
              'Permanently delete this account, reports, cases, plans, reminders, estimates, audits and bookings. Future bookings will be released.',
              'खाता और सारा डेटा स्थायी रूप से हट जाएगा। आगामी बुकिंग रद्द हो जाएगी।',
            )}
          </p>
          {!erase ? (
            <Button variant="danger" onClick={() => warn(true)}>
              {t('Delete all my data', 'मेरा सारा डेटा हटाएँ')}
            </Button>
          ) : (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                const { password } = formData(e)
                run(() => http.delete('/account', { password, confirm: true }), logout)
              }}
            >
              <Input
                required
                type="password"
                name="password"
                autoComplete="current-password"
                label={t('Confirm your password', 'अपना पासवर्ड डालें')}
              />
              <Button type="submit" variant="danger">
                {t('Permanently delete account', 'खाता स्थायी रूप से हटाएँ')}
              </Button>
              <Button variant="secondary" type="button" onClick={() => warn(false)}>
                {t('cancel')}
              </Button>
            </form>
          )}
        </Card>
      )}
      {feedback}
      {confirm && (
        <Modal title={del} onClose={() => set(false)}>
          <p>
            {t(
              'Remove age, city, allergies and consent from your profile?',
              'प्रोफ़ाइल से आयु, शहर, एलर्जी और सहमति हटाएँ?',
            )}
          </p>
          <Button
            variant="danger"
            onClick={() => {
              set(false)
              run(() => api.remove())
            }}
          >
            {del}
          </Button>
          <Button variant="secondary" onClick={() => set(false)}>
            {t('cancel')}
          </Button>
        </Modal>
      )}
    </>
  )
}

import { useState } from 'react'
import { useT } from '@base/context'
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
// TODO(M4): Implement consent and deletion requests.
export default function Profile() {
  const t = useT(),
    api = useApi(),
    [confirm, set] = useState(false),
    { run, result, feedback } = useAction()
  const del = t('Delete my data', 'मेरा डेटा हटाएँ')
  return (
    <>
      <PageHeader title={t('careProfile')} />
      {result?.deleted ? (
        <Toast>{t('Demo profile cleared for this view.', 'इस पेज से डेमो प्रोफ़ाइल हटा दी गई।')}</Toast>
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
                <Alert>{t('Demo only. Changes are temporary.', 'केवल डेमो। बदलाव अस्थायी हैं।')}</Alert>
                <div className="row">
                  <Button type="submit">{t('save')}</Button>
                  <Button variant="danger" onClick={() => set(true)}>
                    {del}
                  </Button>
                </div>
                {result && <Toast>{t('Sample profile updated', 'नमूना प्रोफ़ाइल बदली गई')}</Toast>}
              </form>
            </Card>
          )}
        </Resource>
      )}
      {feedback}
      {confirm && (
        <Modal title={del} onClose={() => set(false)}>
          <p>{t('Clear the sample profile from this screen?', 'इस पेज से नमूना प्रोफ़ाइल हटाएँ?')}</p>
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

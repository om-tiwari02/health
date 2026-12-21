import { useState, useRef } from 'react'
import VoiceInput from '@base/ui/VoiceInput'
import PhotoInput from '../components/PhotoInput'
import SchemeFields from '../components/SchemeFields'
import { useConcern } from '../components/useConcern'
import { useNavigate } from 'react-router-dom'
import { useApp } from '@base/context'
import {
  Card,
  Button,
  PageHeader,
  Input,
  Textarea,
  Select,
  Resource,
  formData,
  useAction,
} from '@base/ui'
import DocumentText from '@base/ui/DocumentText'
import { useApi } from '../api'
export default function Intake() {
  const { screen, text: problem, change, listening, voice } = useConcern(3000)
  const [photo, setPhoto] = useState('')
  const [photoBusy, setPhotoBusy] = useState(false)
  const [scheme, setScheme] = useState({})
  const [procedure, choose] = useState('')
  const { t, lang } = useApp(),
    api = useApi(),
    go = useNavigate(),
    { run, feedback, busy } = useAction()
  const { current: initial } = useRef(api)
  return (
    <>
      <PageHeader title={t('intakeIntake')} />
      <Resource load={initial.procedures}>
        {(procedures) => (
          <Card>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                const data = formData(e)
                if (listening || busy || photoBusy || screen(data.problemText, data.reportSummary))
                  return
                run(
                  () => api.create({ ...data, photo, language: lang }),
                  (c) =>
                    go(
                      c.urgency === 'emergency' ? '/intake/emergency' : '/intake/case/' + c.caseId,
                      api.mock ? { state: c } : undefined,
                    ),
                )
              }}
            >
              <VoiceInput {...voice} disabled={busy || photoBusy} />
              <Textarea
                label={t('Describe your concern', 'अपनी समस्या लिखें')}
                name="problemText"
                maxLength={3000}
                value={problem}
                onChange={(e) => change(e.target.value)}
                required
              />
              <div className="two">
                <Input
                  name="budget"
                  label={t('Budget (₹)', 'बजट (₹)')}
                  type="number"
                  min="0"
                  required
                />
                <Input name="city" label={t('city')} defaultValue="Bhopal" required />
              </div>
              <div className="two">
                <Select
                  name="procedureId"
                  onChange={(e) => choose(e.target.value)}
                  label={t('Procedure to explore', 'प्रक्रिया चुनें')}
                  required
                  options={[
                    { value: '', label: t('Choose a procedure', 'प्रक्रिया चुनें') },
                    ...procedures.map((p) => ({ value: p.procedureId, label: p.name })),
                  ]}
                />
                <Select
                  name="urgency"
                  onChange={(e) => {
                    if (e.target.value === 'emergency') go('/intake/emergency', { replace: true })
                  }}
                  label={t('Your reported urgency', 'आपके अनुसार तात्कालिकता')}
                  options={[
                    { value: 'planned', label: t('Planned', 'नियोजित') },
                    { value: 'soon', label: t('Soon', 'जल्द') },
                    { value: 'emergency', label: t('Emergency', 'आपातकाल') },
                  ]}
                />
              </div>
              <p>
                {t(
                  'For emergencies, contact local emergency services immediately.',
                  'आपातकाल में तुरंत स्थानीय आपात सेवा से संपर्क करें।',
                )}
              </p>
              <h2>{t('Check scheme eligibility (optional)', 'योजना पात्रता जाँचें (वैकल्पिक)')}</h2>
              <SchemeFields values={scheme} set={setScheme} procedureId={procedure} />
              <details>
                <summary className="cursor-pointer font-semibold">
                  {t('Upload report photo or PDF (optional)', 'रिपोर्ट फोटो या PDF जोड़ें (वैकल्पिक)')}
                </summary>
                <DocumentText
                  onText={screen}
                  name="reportSummary"
                  label={
                    import.meta.env.PROD
                      ? t('Report text', 'रिपोर्ट का टेक्स्ट')
                      : t('Sample report', 'नमूना रिपोर्ट')
                  }
                />
              </details>
              <details>
                <summary className="cursor-pointer font-semibold">
                  {t('Affected-area photo (optional)', 'प्रभावित हिस्से की फोटो (वैकल्पिक)')}
                </summary>
                <PhotoInput
                  disabled={busy || listening}
                  photo={photo}
                  onChange={setPhoto}
                  onBusy={setPhotoBusy}
                  screen={screen}
                  problem={problem}
                />
              </details>
              <p>
                {import.meta.env.PROD
                  ? t(
                      'Your case and reviewed report text will be saved. Remove names and identifiers before you submit.',
                      'केस और रिपोर्ट का टेक्स्ट सहेजा जाएगा। पहले नाम और पहचान की जानकारी हटाएँ।',
                    )
                  : t(
                      'Use non-personal information. Submitting saves your case and reviewed text in your account.',
                      'गैर-व्यक्तिगत जानकारी दें। केस और जाँचा हुआ टेक्स्ट आपके खाते में सहेजा जाएगा।',
                    )}
              </p>
              <label>
                <input type="checkbox" required name="consent" value="yes" />{' '}
                {t(
                  'I agree to store my case, reviewed report and attached photo for care planning.',
                  'मैं अपनी जानकारी, जाँची हुई रिपोर्ट और फोटो सहेजने की सहमति देता हूँ।',
                )}
              </label>
              {feedback}
              <Button type="submit" disabled={busy || photoBusy || listening}>
                {t('Create case', 'केस बनाएँ')}
              </Button>
            </form>
          </Card>
        )}
      </Resource>
      <Resource load={initial.cases}>
        {(list) =>
          list.length ? (
            <>
              <h2>{t('Previous cases', 'पिछले केस')}</h2>
              {list.map((c) => (
                <Card className="row justify-between" key={c.caseId}>
                  <p>
                    {c.specialty} · {c.city} · {c.problemText.slice(0, 60)}
                  </p>
                  <Button to={'/intake/case/' + c.caseId}>{t('View', 'देखें')}</Button>
                </Card>
              ))}
            </>
          ) : null
        }
      </Resource>
    </>
  )
}

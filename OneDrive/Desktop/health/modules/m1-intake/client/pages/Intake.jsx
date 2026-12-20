import { useNavigate } from 'react-router-dom'
import { useApp } from '@base/context'
import {
  Card,
  Button,
  PageHeader,
  Input,
  Textarea,
  FileUpload,
  formData,
  useAction,
} from '@base/ui'
import { useApi } from '../api'
// TODO(M1): Validate intake and attach patient reports.
export default function Intake() {
  const { t, lang } = useApp(),
    api = useApi(),
    go = useNavigate(),
    { run, feedback } = useAction()
  return (
    <>
      <PageHeader title={t('intakeIntake')} />
      <Card>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const data = formData(e)
            run(
              () => api.create({ ...data, language: lang }),
              (c) => go('/intake/case/' + c.caseId, { state: c }),
            )
          }}
        >
          <Textarea
            label={t('Describe your concern', 'अपनी समस्या लिखें')}
            name="problemText"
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
          <FileUpload name="report" label={t('Report (optional)', 'रिपोर्ट (वैकल्पिक)')} />
          {feedback}
          <Button type="submit">{t('Create case', 'केस बनाएँ')}</Button>
        </form>
      </Card>
    </>
  )
}

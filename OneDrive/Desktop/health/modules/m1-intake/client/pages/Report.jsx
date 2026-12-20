import { useApp } from '@base/context'
import {
  Card,
  Button,
  PageHeader,
  FileUpload,
  DisclaimerBanner,
  formData,
  useAction,
} from '@base/ui'
import { useApi } from '../api'
// TODO(M1): Show extracted values and source pages.
export default function Report() {
  const { t, lang } = useApp(),
    api = useApi(),
    { run, feedback, result } = useAction()
  return (
    <>
      <PageHeader title={t('intakeReport')} />
      <DisclaimerBanner />
      <Card>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const data = formData(e)
            run(() => api.report(data))
          }}
        >
          <FileUpload
            required
            name="report"
            label={t('Sample report only • PDF or image', 'केवल नमूना रिपोर्ट • PDF या फोटो')}
          />
          <Button type="submit">{t('Show sample summary', 'नमूना सारांश देखें')}</Button>
        </form>
      </Card>
      {feedback}
      {result && (
        <Card className="stack">
          <h2>{t('Sample OCR text', 'नमूना OCR टेक्स्ट')}</h2>
          <p>{result.text}</p>
          <h2>{t('intakeReport')}</h2>
          <p>{result[lang]}</p>
        </Card>
      )}
    </>
  )
}

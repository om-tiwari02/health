import { useNavigate } from 'react-router-dom'
import { useT } from '@base/context'
import {
  Card,
  Button,
  PageHeader,
  Input,
  Select,
  FileUpload,
  Resource,
  formData,
  useAction,
} from '@base/ui'
import { useApi } from '../api'
// TODO(M2): Collect a bill and choose an owned reference.
export default function Audit() {
  const t = useT(),
    api = useApi(),
    go = useNavigate(),
    { run, feedback } = useAction()
  return (
    <>
      <PageHeader title={t('costAudit')} />
      <Resource load={() => api.options()}>
        {({ booking }) => (
          <Card>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                const data = formData(e)
                run(
                  async () => {
                    if (!data.billAmount && !data.file)
                      throw Error(t('Enter an amount or select a file', 'राशि या फ़ाइल दें'))
                    return api.audit({
                      ...data,
                      [data.ref === 'E101' ? 'estimateId' : 'bookingId']: data.ref,
                    })
                  },
                  (a) => go('/cost/audit/' + a.auditId + '?ref=' + data.ref),
                )
              }}
            >
              <Select
                label={t('Compare against', 'तुलना करें')}
                name="ref"
                options={[
                  { value: 'E101', label: 'Indicative estimate E101' },
                  { value: booking.bookingId, label: 'Booking ' + booking.bookingId },
                ]}
              />
              <Input
                label={t('Final bill (₹)', 'अंतिम बिल (₹)')}
                name="billAmount"
                type="number"
                min="1"
              />
              <FileUpload name="file" label={t('Or choose a sample bill', 'या नमूना बिल चुनें')} />
              {feedback}
              <Button type="submit">{t('View sample audit', 'नमूना जाँच देखें')}</Button>
            </form>
          </Card>
        )}
      </Resource>
    </>
  )
}

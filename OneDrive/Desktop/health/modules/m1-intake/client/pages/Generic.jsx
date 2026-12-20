import { useT } from '@base/context'
import { Card, Button, PageHeader, Input, Table, formData, useAction, money } from '@base/ui'
import { useApi } from '../api'
// TODO(M1): Search verified medicine prices.
export default function Generic() {
  const t = useT(),
    api = useApi(),
    { run, result, feedback } = useAction()
  return (
    <>
      <PageHeader
        title={t('intakeGeneric')}
        description={t(
          'Illustrative prices only. Ask a pharmacist before switching medicines.',
          'केवल उदाहरण। दवा बदलने से पहले फार्मासिस्ट से पूछें।',
        )}
      />
      <Card className="stack">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const data = formData(e)
            run(() => api.generic(data))
          }}
        >
          <Input
            label={t('Medicine name', 'दवा का नाम')}
            name="drug"
            required
            defaultValue="DemoCal"
          />
          <Button type="submit">{t('Compare sample prices', 'नमूना कीमतें देखें')}</Button>
        </form>
        {feedback}
        {result && (
          <Table
            headers={[
              t('Brand', 'ब्रांड'),
              t('Generic', 'जेनेरिक'),
              t('Brand price', 'ब्रांड मूल्य'),
              'Jan Aushadhi',
            ]}
            rows={result.map((d) => [d.brand, d.generic, money(d.price), money(d.jan)])}
          />
        )}
      </Card>
    </>
  )
}

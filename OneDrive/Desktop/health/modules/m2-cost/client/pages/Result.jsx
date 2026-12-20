import { useParams } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, Badge, Table, DisclaimerBanner, Resource, money } from '@base/ui'
import { useApi } from '../api'
// TODO(M2): Render live source-backed ranges.
import { useLocation } from 'react-router-dom'
export default function Result() {
  const t = useT(),
    api = useApi(),
    { estimateId: id } = useParams(),
    { state } = useLocation()
  return (
    <>
      <PageHeader title={t('costResult')} description={state?.name} />
      <DisclaimerBanner estimate />
      <Resource load={() => state?.estimate || api.read({ id })}>
        {(e) => (
          <>
            <Card className="stack">
              <div className="row justify-between">
                <h1>
                  {money(e.low)} – {money(e.high)}
                </h1>
                <Badge>
                  {t('Confidence', 'विश्वास')} · {e.confidence}
                </Badge>
              </div>
              <Table
                headers={[
                  t('Item', 'मद'),
                  t('Low', 'न्यूनतम'),
                  t('High', 'अधिकतम'),
                  t('Source', 'स्रोत'),
                ]}
                rows={e.lineItems.map((i) => [i.label, money(i.low), money(i.high), i.source])}
              />
              <h2>{t('Additional expenses', 'अतिरिक्त खर्च')}</h2>
              {e.additionalExpenses.map((i) => (
                <div className="row justify-between" key={i.label}>
                  {i.label}
                  <b>
                    {money(i.low)} – {money(i.high)}
                  </b>
                </div>
              ))}
            </Card>
            <div className="row">
              <Button to={'/cost/optimized/' + id}>{t('costOptimized')}</Button>
              <Button variant="secondary" to={'/discover?caseId=' + encodeURIComponent(e.caseId)}>
                {t('Find hospitals', 'अस्पताल खोजें')}
              </Button>
            </div>
          </>
        )}
      </Resource>
    </>
  )
}

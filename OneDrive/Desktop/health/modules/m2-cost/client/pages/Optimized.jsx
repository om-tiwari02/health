import { useParams } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, Alert, DisclaimerBanner, Resource, money } from '@base/ui'
import { useApi } from '../api'
// TODO(M2): Show eligible savings by source.
export default function Optimized() {
  const t = useT(),
    api = useApi(),
    { estimateId: id } = useParams()
  return (
    <>
      <PageHeader title={t('costOptimized')} />
      <DisclaimerBanner estimate />
      <Resource load={() => api.read({ id })}>
        {(e) => (
          <>
            <div className="two">
              <Card>
                <p>{t('Standard', 'सामान्य')}</p>
                <h2>
                  {money(e.low)} – {money(e.high)}
                </h2>
              </Card>
              <Card className="bg-teal-50">
                <p>{t('With sample discounts', 'नमूना छूट के साथ')}</p>
                <h2>₹12,000 – ₹16,000</h2>
              </Card>
            </div>
            <Alert>{t('Potential savings', 'संभावित बचत')} · ₹3,000</Alert>
            <Button to={'/discover?caseId=' + e.caseId}>{t('Find hospitals', 'अस्पताल खोजें')}</Button>
          </>
        )}
      </Resource>
    </>
  )
}

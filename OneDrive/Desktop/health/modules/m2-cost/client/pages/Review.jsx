import { useSearchParams, useParams } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, PageHeader, Table, Alert, DisclaimerBanner, Resource, money } from '@base/ui'
import { useApi } from '../api'
// TODO(M2): Display discrepancy evidence and review steps.
export default function Review() {
  const t = useT(),
    api = useApi(),
    { auditId: id } = useParams(),
    [params] = useSearchParams()
  const booked = params.get('ref') === 'B101'
  return (
    <>
      <PageHeader title={t('costReview')} />
      <DisclaimerBanner estimate />
      <Resource load={() => api.review({ id })}>
        {(a) => (
          <Card className="stack">
            <Table
              headers={[
                booked ? t('Locked price', 'तय कीमत') : t('Estimate maximum', 'अधिकतम अनुमान'),
                t('Sample bill', 'नमूना बिल'),
              ]}
              rows={[[money(booked ? a.lockedPrice : a.estimateHigh), money(a.billAmount)]]}
            />
            <Alert danger>
              <b>{t('Possible overcharge • sample flag', 'संभावित अतिरिक्त शुल्क • उदाहरण')}</b>
              <div>{a.reason}</div>
            </Alert>
          </Card>
        )}
      </Resource>
    </>
  )
}

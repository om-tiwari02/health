import { useSearchParams, useParams } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, PageHeader, Table, Alert, DisclaimerBanner, Resource, money } from '@base/ui'
import { useApi } from '../api'
export default function Review() {
  const t = useT(),
    api = useApi(),
    { auditId: id } = useParams(),
    [params] = useSearchParams()
  const booked = params.get('ref')?.startsWith('B')
  return (
    <>
      <PageHeader title={t('costReview')} />
      <DisclaimerBanner estimate />
      <Resource load={() => api.review({ id })}>
        {(a) => (
          <Card className="stack">
            <Table
              headers={[
                a.bookingId || (!a.estimateId && booked)
                  ? t('Locked price', 'तय कीमत')
                  : t('Estimate maximum', 'अधिकतम अनुमान'),
                t('Bill amount', 'बिल राशि'),
              ]}
              rows={[
                [
                  money(a.reference ?? (booked ? a.lockedPrice : a.estimateHigh)),
                  money(a.billAmount),
                ],
              ]}
            />
            <Alert danger={a.excess !== 0}>
              <b>
                {a.excess === 0
                  ? t('Within range', 'सीमा के अंदर')
                  : t('Above reference', 'संदर्भ से अधिक') + ' ' + money(a.excess ?? 2500)}
              </b>
              <div>{a.reason}</div>
              {a.duplicateCount > 0 && (
                <p>
                  {t(
                    'Possible repeated charges. Ask for itemized dates and quantities.',
                    'दोहराए गए शुल्क की तारीख और मात्रा जाँचें।',
                  )}{' '}
                  × {a.duplicateCount}
                </p>
              )}
            </Alert>
          </Card>
        )}
      </Resource>
    </>
  )
}

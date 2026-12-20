import { useSearchParams, Link } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, PageHeader, Table, DisclaimerBanner, Resource, money } from '@base/ui'
import { useApi } from '../api'
// TODO(M3): Compare available packages for the same procedure.
export default function Compare() {
  const t = useT(),
    api = useApi(),
    [params] = useSearchParams()
  const facilityIds = (params.get('ids') || 'F1,F2').split(',').slice(0, 4)
  return (
    <>
      <PageHeader title={t('discoverCompare')} />
      <DisclaimerBanner estimate />
      <Resource load={() => api.compare({ facilityIds, caseId: params.get('caseId') })}>
        {(list) => (
          <Card>
            <Table
              headers={[
                t('Facility', 'अस्पताल'),
                ...list.map((f) => (
                  <Link
                    className="text-brand"
                    key={f.facilityId}
                    to={'/discover/facility/' + f.facilityId}
                  >
                    {f.name}
                  </Link>
                )),
              ]}
              rows={[
                [t('Cost', 'खर्च'), ...list.map((f) => money(f.low) + ' – ' + money(f.high))],
                [t('Distance', 'दूरी'), ...list.map((f) => f.km + ' km')],
                [t('Services', 'सेवाएँ'), ...list.map((f) => f.services.join(', '))],
                [t('Specialties', 'विशेषताएँ'), ...list.map((f) => f.specialties.join(', '))],
                [
                  t('Open slots', 'खाली स्लॉट'),
                  ...list.map((f) => (f.open ? t('Yes', 'हाँ') : t('No', 'नहीं'))),
                ],
              ]}
            />
          </Card>
        )}
      </Resource>
    </>
  )
}

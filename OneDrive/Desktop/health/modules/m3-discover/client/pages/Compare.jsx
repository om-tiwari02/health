import { useSearchParams, Link } from 'react-router-dom'
import { useT } from '@base/context'
import {
  Card,
  PageHeader,
  Table,
  DisclaimerBanner,
  Resource,
  Badge,
} from '@base/ui'
import { useApi } from '../api'
import { moneyM3 } from '../utils'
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
                    <Badge
                      tone={f.dataSource === 'synthetic-demo' ? 'mint' : 'slate'}
                      className="ml-2 text-xs"
                    >
                      {f.dataSource === 'synthetic-demo' ? t('Demo', 'डेमो') : t('OSM', 'ओपन स्ट्रीट मैप')}
                    </Badge>
                  </Link>
                )),
              ]}
              rows={[
                [t('Cost', 'खर्च'), ...list.map((f) => moneyM3(f.low) + ' – ' + moneyM3(f.high))],
                [t('Distance', 'दूरी'), ...list.map((f) => f.km !== null && f.km !== undefined ? f.km + ' km' : t('Not available', 'उपलब्ध नहीं'))],
                [t('Services', 'सेवाएँ'), ...list.map((f) => f.services && f.services.length > 0 ? f.services.join(', ') : t('Not available', 'उपलब्ध नहीं'))],
                [t('Specialties', 'विशेषताएँ'), ...list.map((f) => f.specialties && f.specialties.length > 0 ? f.specialties.join(', ') : t('Not available', 'उपलब्ध नहीं'))],
                [
                  t('Open slots', 'खाली स्लॉट'),
                  ...list.map((f) => f.open === true ? t('Yes', 'हाँ') : f.open === false ? t('No', 'नहीं') : t('Not available', 'उपलब्ध नहीं')),
                ],
              ]}
            />
          </Card>
        )}
      </Resource>
    </>
  )
}

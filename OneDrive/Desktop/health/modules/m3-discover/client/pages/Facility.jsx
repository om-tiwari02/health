import { useSearchParams, useParams } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, Badge, Alert, DisclaimerBanner, Resource } from '@base/ui'
import { useApi } from '../api'
import { moneyM3 } from '../utils'
// TODO(M3): Load live facility services and package offers.
export default function Facility() {
  const t = useT(),
    api = useApi(),
    { id } = useParams(),
    [params] = useSearchParams()
  return (
    <>
      <PageHeader title={t('discoverFacility')} />
      <Resource load={() => api.detail({ id })}>
        {(f) => (
          <Card className="stack">
            <h1>{f.name}</h1>
            <p>
              {f.area !== null && f.area !== undefined ? f.area : t('Not available', 'उपलब्ध नहीं')}, Bhopal · {f.km !== null && f.km !== undefined ? f.km + ' km' : t('Not available', 'उपलब्ध नहीं')} · ★ {f.rating !== null && f.rating !== undefined ? f.rating : t('Not available', 'उपलब्ध नहीं')}
            </p>
            <div className="row">
              <Badge>{f.category !== null && f.category !== undefined ? f.category : t('Not available', 'उपलब्ध नहीं')}</Badge>
              {f.ayushmanEmpanelled === true && <Badge>Ayushman</Badge>}
              <Badge tone={f.dataSource === 'synthetic-demo' ? 'mint' : 'slate'}>{f.dataSource === 'synthetic-demo' ? t('Demo', 'डेमो') : t('OSM', 'ओपन स्ट्रीट मैप')}</Badge>
            </div>
            <h2>{f.specialties && f.specialties.length > 0 ? f.specialties.join(', ') : t('Not available', 'उपलब्ध नहीं')}</h2>
            <p>{f.services && f.services.length > 0 ? f.services.join(' · ') : t('Not available', 'उपलब्ध नहीं')}</p>
            <h2>
              {moneyM3(f.low)} – {moneyM3(f.high)}
            </h2>
            <DisclaimerBanner estimate />
            {f.open === true ? (
              <Button
                to={
                  '/care/plans?facilityId=' +
                  f.facilityId +
                  '&caseId=' +
                  encodeURIComponent(params.get('caseId') || 'C101')
                }
              >
                {t('View package slots', 'पैकेज स्लॉट देखें')}
              </Button>
            ) : f.open === false ? (
              <Alert>{t('No open slots', 'कोई खाली स्लॉट नहीं')}</Alert>
            ) : (
              <Alert>{t('Availability not available', 'उपलब्धता उपलब्ध नहीं')}</Alert>
            )}
          </Card>
        )}
      </Resource>
    </>
  )
}

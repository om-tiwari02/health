import { useSearchParams, useParams } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, Badge, Alert, DisclaimerBanner, Resource, money } from '@base/ui'
import { useApi } from '../api'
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
              {f.area}, Bhopal · {f.km} km · ★ {f.rating}
            </p>
            <div className="row">
              <Badge>{f.category}</Badge>
              {f.ayushmanEmpanelled && <Badge>Ayushman</Badge>}
            </div>
            <h2>{f.specialties.join(', ')}</h2>
            <p>{f.services.join(' · ')}</p>
            <h2>
              {money(f.low)} – {money(f.high)}
            </h2>
            <DisclaimerBanner estimate />
            {f.open ? (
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
            ) : (
              <Alert>{t('No open slots', 'कोई खाली स्लॉट नहीं')}</Alert>
            )}
          </Card>
        )}
      </Resource>
    </>
  )
}

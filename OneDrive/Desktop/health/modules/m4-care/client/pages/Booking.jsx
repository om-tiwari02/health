import { useParams } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, Badge, Alert, Resource, money } from '@base/ui'
import { useApi } from '../api'
// TODO(M4): Show a saved price lock and terms.
import { useLocation } from 'react-router-dom'
import sample from '../../mocks/slot.json'
export default function Booking() {
  const t = useT(),
    api = useApi(),
    { bookingId: id } = useParams(),
    { state } = useLocation(),
    s = state?.slot || sample
  return (
    <>
      <PageHeader title={t('careBooking')} />
      <Resource load={() => state?.booking || api.booking({ id })}>
        {(b) => (
          <Card className="stack">
            <div className="row">
              <Badge>{b.status}</Badge>
              {b.bookingId} · {b.slotId} · {s.date}
            </div>
            <h1>
              {t('Locked price', 'तय कीमत')} · {money(b.lockedPrice)}
            </h1>
            <p>
              {t('Included', 'शामिल')} · {s.inclusions.join(', ')}
            </p>
            <p>
              {t('Excluded', 'शामिल नहीं')} · {s.exclusions.join(', ')}
            </p>
            <Alert>
              {t('Sample only. No appointment was made.', 'केवल उदाहरण। वास्तविक बुकिंग नहीं हुई।')}
            </Alert>
            <div className="row">
              <Button to="/care/plans/PL101">{t('carePlan')}</Button>
              <Button variant="secondary" to={'/cost/audit?caseId=' + b.caseId}>
                {t('Check bill', 'बिल जाँचें')}
              </Button>
            </div>
          </Card>
        )}
      </Resource>
    </>
  )
}

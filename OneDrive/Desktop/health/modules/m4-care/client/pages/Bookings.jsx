import { useT } from '@base/context'
import { Card, PageHeader, Badge, Table, Resource, money } from '@base/ui'
import { useApi } from '../api'
// TODO(M4): Show hospital bookings only.
export default function Bookings() {
  const t = useT(),
    api = useApi()
  return (
    <>
      <PageHeader title={t('careBookings')} />
      <Resource load={() => api.bookings()}>
        {(list) => (
          <Card>
            <Table
              headers={[
                t('Booking', 'बुकिंग'),
                t('Slot', 'स्लॉट'),
                t('Locked price', 'तय कीमत'),
                t('status'),
              ]}
              rows={list.map((b) => [
                b.bookingId,
                b.slotId,
                money(b.lockedPrice),
                <Badge key={b.bookingId}>{b.status}</Badge>,
              ])}
            />
          </Card>
        )}
      </Resource>
    </>
  )
}

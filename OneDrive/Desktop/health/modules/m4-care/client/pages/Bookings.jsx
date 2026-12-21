import { useState } from 'react'
import DocumentText from '@base/ui/DocumentText'
import { billTotal } from '../../../../base/shared/bill'
import { useT } from '@base/context'
import { Card, PageHeader, Badge, Table, Resource, money, Input, Button, useAction } from '@base/ui'
import { useApi } from '../api'
export default function Bookings() {
  const t = useT(),
    api = useApi(),
    [active, choose] = useState(null),
    [amount, set] = useState(''),
    { run, feedback, busy } = useAction()
  return (
    <>
      <PageHeader title={t('careBookings')} />
      {feedback}
      {active && (
        <Card key={active}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              run(
                () => api.bill(active, amount),
                () => choose(null),
              )
            }}
          >
            <h2>{active}</h2>
            <DocumentText
              name="bill"
              label={t('Read itemized bill locally', 'बिल इस डिवाइस पर पढ़ें')}
              onText={(v) => set(billTotal(v))}
            />
            <Input
              required
              type="number"
              min="0.01"
              step="0.01"
              label={t('Total to share with patient (₹)', 'मरीज़ को भेजी जाने वाली राशि (₹)')}
              value={amount}
              onChange={(e) => set(e.target.value)}
            />
            <Button type="submit" disabled={busy}>
              {t('Share total only', 'केवल राशि साझा करें')}
            </Button>
            <Button variant="secondary" onClick={() => choose(null)}>
              {t('cancel')}
            </Button>
          </form>
        </Card>
      )}
      <Resource load={() => api.bookings()}>
        {(list) => (
          <Card>
            <Table
              headers={[
                t('Booking', 'बुकिंग'),
                t('Slot', 'स्लॉट'),
                t('Locked price', 'तय कीमत'),
                t('status'),
                t('Hospital bill', 'अस्पताल का बिल'),
                t('Visit', 'मुलाकात'),
              ]}
              rows={list.map((b) => [
                b.bookingId,
                b.slotId,
                money(b.lockedPrice),
                <Badge key={b.bookingId}>{b.status}</Badge>,
                <Button
                  key={b.bookingId}
                  variant="secondary"
                  onClick={() => {
                    choose(b.bookingId)
                    set(b.billAmount || '')
                  }}
                >
                  {b.billAmount ? money(b.billAmount) : t('Add bill', 'बिल जोड़ें')}
                </Button>,
                !api.mock && b.status === 'Confirmed' ? (
                  <Button
                    key={'visit' + b.bookingId}
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          t(
                            'Confirm that the patient attended and treatment is complete?',
                            'क्या मरीज़ आया था और इलाज पूरा हो गया है?',
                          ),
                        )
                      )
                        run(() => api.complete(b.bookingId))
                    }}
                  >
                    {t('Confirm visit', 'मुलाकात की पुष्टि')}
                  </Button>
                ) : (
                  '—'
                ),
              ])}
            />
          </Card>
        )}
      </Resource>
    </>
  )
}

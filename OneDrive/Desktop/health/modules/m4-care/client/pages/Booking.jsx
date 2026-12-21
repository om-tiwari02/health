import { useParams } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, Badge, Alert, Resource, money, useAction } from '@base/ui'
import { useApi } from '../api'
export default function Booking() {
  const t = useT(),
    api = useApi(),
    { bookingId: id } = useParams()
  const { run, busy, feedback } = useAction()
  return (
    <>
      <PageHeader title={t('careBooking')} />
      <Resource load={() => api.details({ id })}>
        {({ booking: b, slot: s }) => (
          <Card className="stack">
            <div className="row">
              <Badge>{b.status}</Badge>
              {b.bookingId} · {b.slotId} · {s.date}
            </div>
            <h2>
              {s.facility} · {s.procedure}
            </h2>
            {b.acceptedAt && (
              <p>
                {t('Accepted', 'स्वीकृत')} ·{' '}
                {new Date(b.acceptedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
              </p>
            )}
            <h1>
              {t('Locked price', 'तय कीमत')} · {money(b.lockedPrice)}
            </h1>
            <p>
              {t('Included', 'शामिल')} · {s.inclusions.join(', ')}
            </p>
            <p>
              {t('Excluded', 'शामिल नहीं')} · {s.exclusions.join(', ')}
            </p>
            {b.billAmount && (
              <p>
                {t('Hospital-submitted bill', 'अस्पताल का बिल')} · {money(b.billAmount)}
              </p>
            )}
            {b.status === 'Completed' &&
              (b.rating ? (
                <p>
                  {t('Your rating', 'आपकी रेटिंग')} · ★ {b.rating}/5
                </p>
              ) : (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const rating = Number(new FormData(e.currentTarget).get('rating'))
                    run(() => api.review(id, rating))
                  }}
                >
                  <label>
                    <input type="checkbox" required />{' '}
                    {t(
                      'I attended this visit. Count my rating in the public average.',
                      'मैं इस मुलाकात में उपस्थित था। मेरी रेटिंग सार्वजनिक औसत में जोड़ें।',
                    )}
                  </label>
                  <select name="rating" className="control" required defaultValue="">
                    <option value="">{t('Rate this visit', 'रेटिंग दें')}</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option value={n} key={n}>
                        {n} / 5
                      </option>
                    ))}
                  </select>
                  {feedback}
                  <Button type="submit" disabled={busy}>
                    {t('Submit rating once', 'रेटिंग एक बार भेजें')}
                  </Button>
                </form>
              ))}
            <Alert>
              {import.meta.env.PROD
                ? t(
                    'Keep this booking reference and confirm arrival instructions with the hospital.',
                    'बुकिंग नंबर सुरक्षित रखें और आने के निर्देश अस्पताल से लें।',
                  )
                : t(
                    'Reserved in CareNav only. No real hospital appointment.',
                    'CareNav में बुकिंग पंजीकृत हो गई है।',
                  )}
            </Alert>
            <div className="row">
              <Button onClick={() => window.print()}>
                {t('Print or save PDF', 'प्रिंट या PDF सहेजें')}
              </Button>
              <Button to={'/care/plans/' + (b.planId || 'PL101')}>{t('carePlan')}</Button>
              <Button
                variant="secondary"
                to={'/cost/audit?caseId=' + b.caseId + '&ref=' + b.bookingId}
              >
                {t('Check bill', 'बिल जाँचें')}
              </Button>
            </div>
          </Card>
        )}
      </Resource>
    </>
  )
}

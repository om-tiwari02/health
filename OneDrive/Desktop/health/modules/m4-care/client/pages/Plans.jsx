import { useSearchParams, useNavigate } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, EmptyState, Resource, useAction, money } from '@base/ui'
import { useApi } from '../api'
// TODO(M4): Connect selected package to a patient plan.
import facilities from '../../mocks/facilities.json'
import procedures from '../../mocks/procedures.json'
export default function Plans() {
  const t = useT(),
    api = useApi(),
    [params] = useSearchParams(),
    go = useNavigate(),
    { run, feedback } = useAction()
  const facilityId = params.get('facilityId') || 'F1',
    caseId = params.get('caseId') || 'C101'
  return (
    <>
      <PageHeader title={t('carePlans')}>
        <Button
          variant="secondary"
          onClick={() =>
            run(
              () => api.create({ caseId }),
              (p) => go('/care/plans/' + p.planId),
            )
          }
        >
          {t('Create plan', 'योजना बनाएँ')}
        </Button>
      </PageHeader>
      <Resource load={() => api.plans()}>
        {(list) =>
          list.map((p) => (
            <Card className="row justify-between" key={p.planId}>
              <div>
                <h2>{p.name}</h2>
                <p>{p.facility}</p>
              </div>
              <Button to={'/care/plans/' + p.planId}>{t('carePlan')}</Button>
            </Card>
          ))
        }
      </Resource>
      <h2>{t('Available packages', 'उपलब्ध पैकेज')}</h2>
      {feedback}
      <Resource load={() => api.slots({ facilityId })}>
        {(list) =>
          list.length ? (
            list.map((s) => (
              <Card className="stack" key={s.slotId}>
                <h2>{facilities.find((f) => f.facilityId === s.facilityId)?.name}</h2>
                <p>
                  {procedures.find((p) => p.procedureId === s.procedureId)?.name} · {s.date}
                </p>
                <b>{money(s.packagePrice)}</b>
                <p>
                  {t('Includes', 'शामिल')} · {s.inclusions.join(', ')}
                </p>
                <p>
                  {t('Excludes', 'शामिल नहीं')} · {s.exclusions.join(', ')}
                </p>
                <Button
                  onClick={() =>
                    run(
                      () => api.book({ caseId, slotId: s.slotId }),
                      (booking) =>
                        go('/care/booking/' + booking.bookingId, { state: { booking, slot: s } }),
                    )
                  }
                >
                  {t('Book demo slot', 'डेमो स्लॉट बुक करें')}
                </Button>
              </Card>
            ))
          ) : (
            <EmptyState />
          )
        }
      </Resource>
    </>
  )
}

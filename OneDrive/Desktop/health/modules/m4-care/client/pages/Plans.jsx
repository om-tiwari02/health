import { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, EmptyState, Select, Resource, useAction, money } from '@base/ui'
import { useApi } from '../api'
export default function Plans() {
  const api = useApi()
  return <Resource load={() => api.catalog()}>{(catalog) => <PlanList {...catalog} />}</Resource>
}
function PlanList({ facilities, procedures }) {
  const t = useT(),
    api = useApi(),
    [params] = useSearchParams(),
    go = useNavigate(),
    { run, feedback, busy } = useAction()
  const facilityId = params.get('facilityId') || '',
    caseId = params.get('caseId') || '',
    estimateId = params.get('estimateId') || ''
  const [timing, confirm] = useState(false)
  const [procedureId, choose] = useState(params.get('procedureId') || '')
  return (
    <>
      <PageHeader title={t('carePlans')}>
        {(caseId || estimateId || procedureId) && (
          <Button
            variant="secondary"
            onClick={() =>
              run(
                () => api.create({ caseId, estimateId, facilityId, procedureId }),
                (p) => go('/care/plans/' + p.planId),
              )
            }
          >
            {t('Create plan', 'योजना बनाएँ')}
          </Button>
        )}
      </PageHeader>
      {!caseId && !estimateId && (
        <Select
          label={t('procedure')}
          value={procedureId}
          onChange={(e) => choose(e.target.value)}
          options={[
            { value: '', label: t('All procedures', 'सभी प्रक्रियाएँ') },
            ...procedures.map((p) => ({ label: p.name, value: p.procedureId })),
          ]}
        />
      )}
      {caseId && (
        <p>
          {t('Case', 'केस')} · {caseId.slice(-8)}
        </p>
      )}
      <Resource load={() => api.plans()}>
        {(list) =>
          !list.length ? (
            <p>
              {t(
                'Choose a procedure to create a plan or book a package below.',
                'योजना के लिए प्रक्रिया चुनें या नीचे पैकेज बुक करें।',
              )}
            </p>
          ) : (
            list.map((p) => (
              <Card className="row justify-between" key={p.planId}>
                <div>
                  <h2>{p.name}</h2>
                  <p>{p.facility}</p>
                </div>
                <Button to={'/care/plans/' + p.planId}>{t('carePlan')}</Button>
              </Card>
            ))
          )
        }
      </Resource>
      <h2>{t('Available packages', 'उपलब्ध पैकेज')}</h2>
      {feedback}
      {facilityId && caseId && (
        <Button variant="secondary" to={'/care/plans?caseId=' + encodeURIComponent(caseId)}>
          {t('Compare all facilities', 'सभी अस्पताल देखें')}
        </Button>
      )}
      {!caseId && (
        <Button to="/intake/form">
          {t('Select or create a case for a private offer', 'निजी ऑफ़र के लिए केस बनाएँ या चुनें')}
        </Button>
      )}
      <Resource
        key={[procedureId, timing, facilityId, caseId].join(':')}
        load={() =>
          api.offers({ facilityId, procedureId, caseId, confirmTiming: timing ? 'yes' : 'no' })
        }
      >
        {({ offers: list, eligible, first, flexible, matched }) => (
          <>
            {matched && first && (
              <p>
                {t('Earliest listed date', 'पहली उपलब्ध तारीख')} · {first}.{' '}
                {t(
                  'Check timing and treatment with your doctor. A listing gives no medical clearance.',
                  'समय और उपचार की पुष्टि डॉक्टर से करें।',
                )}
              </p>
            )}
            {eligible && (
              <Card className="stack">
                <label>
                  <input
                    type="checkbox"
                    name="doctor"
                    checked={timing}
                    onChange={(e) => confirm(e.target.checked)}
                  />{' '}
                  {t(
                    'I confirmed with my doctor that this is elective and dates up to 14 days after the first opening are suitable. Compare those dates too.',
                    'डॉक्टर ने पुष्टि की है कि यह वैकल्पिक है और पहली तारीख से 14 दिन बाद तक की तारीखें उचित हैं। वे तारीखें भी देखें।',
                  )}
                </label>
              </Card>
            )}
            {list.length ? (
              list.map((s, index) => (
                <Card className="stack" key={s.slotId}>
                  <h2>{facilities.find((f) => f.facilityId === s.facilityId)?.name}</h2>
                  <p>
                    {procedures.find((p) => p.procedureId === s.procedureId)?.name} · {s.date}
                  </p>
                  <div className="row">
                    {s.postedPrice > s.packagePrice && <del>{money(s.postedPrice)}</del>}
                    <b className="text-2xl text-teal-800">{money(s.packagePrice)}</b>
                    {matched && index === 0 && (
                      <span>{t('Lowest matching package', 'सबसे कम पैकेज')}</span>
                    )}
                  </div>
                  {flexible && s.later && s.difference > 0 && (
                    <p>
                      {money(s.difference)}{' '}
                      {t(
                        'below the earliest package. Confirm this exact date with your doctor.',
                        'पहले पैकेज से कम। डॉक्टर से तारीख की पुष्टि करें।',
                      )}
                    </p>
                  )}
                  {s.gap != null && (
                    <p>
                      {s.gap
                        ? t('Above your private budget by ', 'आपके बजट से अधिक ') + money(s.gap)
                        : t('Within your private budget', 'आपके बजट के अंदर')}
                    </p>
                  )}
                  <p>
                    {t('Includes', 'शामिल')} · {s.inclusions.join(', ')}
                  </p>
                  <p>
                    {t('Excludes', 'शामिल नहीं')} · {s.exclusions.join(', ')}
                  </p>
                  {matched && (
                    <form
                      className="stack"
                      onSubmit={(e) => {
                        e.preventDefault()
                        run(
                          () =>
                            api.book({
                              caseId,
                              slotId: s.slotId,
                              accepted: true,
                              acceptedPrice: s.packagePrice,
                              confirmTiming: flexible ? 'yes' : 'no',
                            }),
                          (booking) => go('/care/booking/' + booking.bookingId),
                        )
                      }}
                    >
                      <label>
                        <input type="checkbox" required name="accept" />{' '}
                        {t(
                          'I accept this price, date and package terms. Only the booking reference, slot, price and status will be shared.',
                          'मैं यह कीमत, तारीख और शर्तें स्वीकार करता हूँ। बुकिंग नंबर, स्लॉट, कीमत और स्थिति ही साझा होंगे।',
                        )}
                      </label>
                      <Button type="submit" disabled={busy}>
                        {t('Accept and lock price', 'स्वीकार करें और कीमत तय करें')}
                      </Button>
                    </form>
                  )}
                </Card>
              ))
            ) : (
              <EmptyState>
                {t(
                  'No matching packages. Contact a hospital directly for availability.',
                  'कोई पैकेज नहीं मिला। अस्पताल से संपर्क करें।',
                )}
              </EmptyState>
            )}
          </>
        )}
      </Resource>
    </>
  )
}

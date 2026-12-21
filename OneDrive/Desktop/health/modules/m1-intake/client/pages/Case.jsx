import { useParams, Navigate } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, Badge, DisclaimerBanner, Resource, money } from '@base/ui'
import { useApi } from '../api'
import { useMocks } from '@base/http'
import { useLocation } from 'react-router-dom'
export default function Case() {
  const t = useT(),
    api = useApi(),
    { caseId } = useParams(),
    { state } = useLocation(),
    mock = useMocks()
  const query = '?caseId=' + encodeURIComponent(caseId)
  return (
    <>
      <PageHeader title={t('intakeCase')} />
      <Resource load={() => (mock && state) || api.caseById({ id: caseId })}>
        {(c) =>
          c.urgency === 'emergency' ? (
            <Navigate to="/intake/emergency" replace />
          ) : (
            <Card className="stack">
              <div className="row">
                <h2>
                  {c.caseId} · {c.specialty}
                </h2>
                <Badge>{c.urgency}</Badge>
              </div>
              <p>{c.problemText}</p>
              <p>
                {c.city} · {t('Your private budget', 'आपका निजी बजट')} · {money(c.budget)}
              </p>
              <p className="whitespace-pre-wrap break-words">{c.reportSummary}</p>
              {c.photo && (
                <details>
                  <summary>{t('View attached photo', 'जुड़ी फोटो देखें')}</summary>
                  <img
                    src={c.photo}
                    className="max-h-72 object-contain"
                    alt={t('Your attached photo', 'आपकी फोटो')}
                  />
                </details>
              )}
              <Button variant="secondary" to={'/intake/eligibility' + query}>
                {t('intakeEligibility')}
              </Button>
              <Button variant="secondary" to="/intake/generic">
                {t('intakeGeneric')}
              </Button>
              <Button to={'/care/plans' + query}>
                {t('Compare private offers', 'निजी ऑफ़र देखें')}
              </Button>
              <div className="stack">
                {c.eligibleSchemes.map((s) => (
                  <p key={s.name}>
                    <strong>{s.name}</strong> · {s.reason}
                  </p>
                ))}
              </div>

              <div className="row">
                <Button to={'/cost/estimate' + query}>
                  {t('Get cost estimate', 'खर्च का अनुमान लें')}
                </Button>
                <Button to={'/discover' + query} variant="secondary">
                  {t('Find hospitals', 'अस्पताल खोजें')}
                </Button>
              </div>
            </Card>
          )
        }
      </Resource>
      <DisclaimerBanner />
    </>
  )
}

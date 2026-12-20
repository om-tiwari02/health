import { useParams } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, Badge, DisclaimerBanner, Resource, money } from '@base/ui'
import { useApi } from '../api'
// TODO(M1): Display a saved case with triage status.
import { useLocation } from 'react-router-dom'
export default function Case() {
  const t = useT(),
    api = useApi(),
    { caseId } = useParams(),
    { state } = useLocation()
  const query = '?caseId=' + encodeURIComponent(caseId)
  return (
    <>
      <PageHeader title={t('intakeCase')} />
      <Resource load={() => state || api.caseById({ id: caseId })}>
        {(c) => (
          <Card className="stack">
            <div className="row">
              <h2>
                {c.caseId} · {c.specialty}
              </h2>
              <Badge>{c.urgency}</Badge>
            </div>
            <p>{c.problemText}</p>
            <p>
              {c.city} · {money(c.budget)}
            </p>
            <p>{c.reportSummary}</p>
            <div className="row">
              {c.eligibleSchemes.map((s) => (
                <Badge key={s.name}>{s.name}</Badge>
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
        )}
      </Resource>
      <DisclaimerBanner />
    </>
  )
}

import { useSearchParams } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, PageHeader, Badge, Resource } from '@base/ui'
import { useApi } from '../api'
// TODO(M1): Request eligibility evidence with consent.
export default function Eligibility() {
  const t = useT(),
    api = useApi(),
    [params] = useSearchParams()
  return (
    <>
      <PageHeader
        title={t('intakeEligibility')}
        description={t(
          'Sample matches only. Eligibility has not been verified.',
          'केवल उदाहरण। पात्रता की पुष्टि नहीं हुई है।',
        )}
      />
      <Resource load={() => api.schemes({ caseId: params.get('caseId') || 'C101' })}>
        {(list) =>
          list.map((s) => (
            <Card key={s.name} className="row justify-between">
              <h2>{s.name}</h2>
              <Badge>{s.reason}</Badge>
            </Card>
          ))
        }
      </Resource>
    </>
  )
}

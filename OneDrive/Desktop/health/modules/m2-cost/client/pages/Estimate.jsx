import { useSearchParams, useNavigate } from 'react-router-dom'
import { useT } from '@base/context'
import {
  Card,
  Button,
  PageHeader,
  Input,
  Select,
  Badge,
  DisclaimerBanner,
  Resource,
  formData,
  useAction,
} from '@base/ui'
import { useApi } from '../api'
// TODO(M2): Prefill from the authorized case and validate inputs.
export default function Estimate() {
  const t = useT(),
    api = useApi(),
    go = useNavigate(),
    [params] = useSearchParams(),
    { run, feedback } = useAction()
  const caseId = params.get('caseId')
  return (
    <>
      <PageHeader title={t('costEstimate')} />
      <DisclaimerBanner estimate />
      <Resource load={() => api.options({ caseId: caseId || '' })}>
        {({ procedures, patientCase: c }) => (
          <Card>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                const data = formData(e)
                run(
                  () => api.create({ ...data, caseId }),
                  (estimate) =>
                    go('/cost/result/' + estimate.estimateId, {
                      state: {
                        estimate,
                        name: procedures.find((p) => p.procedureId === data.procedureId).name,
                      },
                    }),
                )
              }}
            >
              {caseId && (
                <Badge>
                  {caseId} · {c.specialty}
                </Badge>
              )}
              <div className="two">
                <Select
                  label={t('procedure')}
                  name="procedureId"
                  defaultValue={caseId ? c.procedureId : undefined}
                  options={procedures.map((p) => ({ value: p.procedureId, label: p.name }))}
                />
                <Input
                  label={t('city')}
                  defaultValue={caseId ? c.city : 'Bhopal'}
                  required
                  name="city"
                />
                <Select
                  label={t('Hospital category', 'अस्पताल श्रेणी')}
                  name="hospital"
                  options={['Charity', 'Government', 'Private']}
                />
                <Select
                  label={t('Room category', 'कमरा श्रेणी')}
                  name="room"
                  options={['General', 'Semi-private', 'Private']}
                />
              </div>
              {feedback}
              <Button type="submit">{t('Get estimate', 'अनुमान देखें')}</Button>
            </form>
          </Card>
        )}
      </Resource>
    </>
  )
}

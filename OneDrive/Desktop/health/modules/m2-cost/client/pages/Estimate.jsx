import { useState } from 'react'
import { useMocks } from '@base/http'
import { schedules } from '../../schedules'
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
export default function Estimate() {
  const t = useT(),
    api = useApi(),
    go = useNavigate(),
    [params] = useSearchParams(),
    { run, feedback } = useAction()
  const mock = useMocks()
  const [selection, choose] = useState('')
  const [published, show] = useState(!mock)
  const caseId = params.get('caseId')
  return (
    <>
      <PageHeader
        title={t('costEstimate')}
        description={t(
          'Compare scheme schedules and published Bhopal cost ranges.',
          'भोपाल की प्रकाशित कीमतें और योजना दरें देखें।',
        )}
      />
      <DisclaimerBanner estimate />
      <Resource load={() => api.options({ caseId: caseId || '' })}>
        {({ procedures, patientCase: c, cohorts = [], partnerRates = [] }) => (
          <Card>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                const data = formData(e)
                if (caseId) data.procedureId = c.procedureId
                if (data.rateCode?.startsWith('partner-')) {
                  const r = partnerRates[Number(data.rateCode.slice(8))]
                  Object.assign(data, { partnerId: r.facilityId, posted: r.posted })
                  delete data.rateCode
                }
                if (data.rateCode?.startsWith('observed-')) {
                  const g = cohorts[Number(data.rateCode.slice(9))]
                  Object.assign(data, { hospital: g.hospital, room: g.room, observed: 'yes' })
                  delete data.rateCode
                }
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
                  {caseId.slice(-8)} · {c.specialty}
                </Badge>
              )}
              <div className="two">
                <Select
                  label={t('procedure')}
                  disabled={!!caseId}
                  name="procedureId"
                  onChange={(e) => choose(e.target.value)}
                  defaultValue={caseId ? c.procedureId : procedures[0]?.procedureId}
                  options={procedures.map((p) => ({ value: p.procedureId, label: p.name }))}
                />
                <Input
                  label={t('city')}
                  key={String(published)}
                  readOnly={published}
                  defaultValue={published ? 'Bhopal' : c?.city || 'Bhopal'}
                  required
                  name="city"
                />
              </div>
              {import.meta.env.DEV && !mock && (
                <div className="row">
                  <Button variant={published ? 'primary' : 'secondary'} onClick={() => show(true)}>
                    {t('Published rates', 'प्रकाशित दरें')}
                  </Button>
                  <Button
                    variant={!published ? 'primary' : 'secondary'}
                    onClick={() => show(false)}
                  >
                    {t('Comparison estimate', 'तुलनात्मक अनुमान')}
                  </Button>
                </div>
              )}
              {published ? (
                <>
                  <Select
                    name="rateCode"
                    required
                    key={selection}
                    label={t('Match the exact service on your referral', 'पर्चे से सही सेवा मिलाएँ')}
                    options={[
                      { label: t('Select a service and schedule', 'सेवा और दर सूची चुनें'), value: '' },
                      ...partnerRates.flatMap((r, i) =>
                        r.procedureId ===
                        (c?.procedureId || selection || procedures[0]?.procedureId)
                          ? [
                              {
                                value: 'partner-' + i,
                                label:
                                  r.name +
                                  ' • ' +
                                  t('Hospital rate card', 'अस्पताल दर सूची') +
                                  ' • ' +
                                  r.posted.slice(0, 10),
                              },
                            ]
                          : [],
                      ),
                      ...cohorts.flatMap((g, i) =>
                        g.procedureId ===
                        (c?.procedureId || selection || procedures[0]?.procedureId)
                          ? [
                              {
                                value: 'observed-' + i,
                                label: g.source + ' • ' + g.hospital + ' • ' + g.room,
                              },
                            ]
                          : [],
                      ),
                      ...schedules
                        .filter(
                          (x) =>
                            x.procedureId ===
                            (c?.procedureId || selection || procedures[0]?.procedureId),
                        )
                        .map((x) => ({
                          value: x.code,
                          label: x.scheme + ' • ' + (x.guide ? '' : x.code + ' • ') + x.label,
                        })),
                    ]}
                  />
                  <p>
                    {t(
                      'Published guides and historical Tier II benchmarks. Check eligibility and current rates with the hospital.',
                      'पुरानी टियर II दरें। अस्पताल से पात्रता और वर्तमान दर की पुष्टि करें।',
                    )}
                  </p>
                </>
              ) : (
                <div className="two">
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
              )}
              {feedback}
              <Button type="submit">{t('Get estimate', 'अनुमान देखें')}</Button>
            </form>
          </Card>
        )}
      </Resource>
    </>
  )
}

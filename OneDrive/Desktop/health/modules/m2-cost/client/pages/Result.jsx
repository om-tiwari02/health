import { referenceFor } from '../../schedules'
import { useParams } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, Badge, Table, DisclaimerBanner, Resource, money } from '@base/ui'
import { useApi } from '../api'
import { useLocation } from 'react-router-dom'
export default function Result() {
  const t = useT(),
    api = useApi(),
    { estimateId: id } = useParams(),
    { state } = useLocation()
  return (
    <>
      <PageHeader title={t('costResult')} description={state?.name} />
      <DisclaimerBanner estimate />
      <Resource load={() => api.read({ id })}>
        {(e) => (
          <>
            <Card className="stack">
              <div className="row justify-between">
                <h1>
                  {money(e.low)} – {money(e.high)}
                </h1>
                <Badge>
                  {t('Confidence', 'विश्वास')} · {e.confidence}
                </Badge>
              </div>
              <Table
                headers={[
                  t('Item', 'मद'),
                  t('Low', 'न्यूनतम'),
                  t('High', 'अधिकतम'),
                  t('Source', 'स्रोत'),
                ]}
                rows={e.lineItems.map((i) => [i.label, money(i.low), money(i.high), i.source])}
              />
              {referenceFor(e) && <Reference row={referenceFor(e)} />}
              {e.additionalExpenses.length > 0 && (
                <h2>{t('Additional expenses', 'अतिरिक्त खर्च')}</h2>
              )}
              {e.additionalExpenses.map((i) => (
                <div className="row justify-between" key={i.label}>
                  {i.label}
                  <b>
                    {money(i.low)} – {money(i.high)}
                  </b>
                </div>
              ))}
            </Card>
            <div className="row">
              {e.caseId && (
                <Button
                  variant="secondary"
                  to={'/intake/eligibility?caseId=' + encodeURIComponent(e.caseId)}
                >
                  {t('Check schemes and savings', 'योजनाएँ और बचत जाँचें')}
                </Button>
              )}
              <Button variant="secondary" to={'/cost/audit?ref=' + id}>
                {t('costAudit')}
              </Button>
              <Button
                to={
                  '/care/plans?caseId=' +
                  e.caseId +
                  '&estimateId=' +
                  id +
                  '&procedureId=' +
                  e.procedureId
                }
              >
                {t('Create care plan', 'देखभाल योजना बनाएँ')}
              </Button>
              <Button to={'/cost/optimized/' + id}>{t('costOptimized')}</Button>
              <Button
                variant="secondary"
                to={
                  '/discover?caseId=' +
                  encodeURIComponent(e.caseId) +
                  (import.meta.env.PROD || referenceFor(e) ? '&mode=directory' : '&mode=demo') +
                  '&procedureId=' +
                  e.procedureId
                }
              >
                {t('Find hospitals', 'अस्पताल खोजें')}
              </Button>
            </div>
          </>
        )}
      </Resource>
    </>
  )
}

function Reference({ row }) {
  const t = useT()
  return (
    <aside className="text-sm bg-teal-50 rounded-xl p-4 stack">
      <a className="underline" target="_blank" rel="noreferrer" href={row.url}>
        {row.source} ↗
      </a>
      <p>
        {row.guide
          ? t(
              'Indicative comparison for R.K. Hospital and similar Bhopal providers. Ask the hospital for a written quote covering your exact service.',
              'आर.के. अस्पताल और भोपाल के समान अस्पतालों की सांकेतिक कीमतें। अपनी सेवा के लिए लिखित अनुमान लें।',
            )
          : row.scheme === 'CGHS 2025'
            ? t(
                'Low and high show non-NABH and NABH rates for the semi-private schedule.',
                'कम और अधिक दरें अर्ध-निजी सूची की गैर-NABH और NABH दरें हैं।',
              )
            : t(
                'National Tier II procedure rate. State rates and implant rules may differ.',
                'राष्ट्रीय टियर II प्रक्रिया दर। राज्य की दर और इम्प्लांट के नियम अलग हो सकते हैं।',
              )}
      </p>
      <p>
        {t(
          'This benchmark does not establish eligibility or your final bill. Verify the service code and exclusions.',
          'इससे पात्रता या अंतिम बिल तय नहीं होता। सेवा कोड और अपवर्जन जाँचें।',
        )}
      </p>
    </aside>
  )
}

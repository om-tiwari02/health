import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, Input, PageHeader, Alert, DisclaimerBanner, Resource, money } from '@base/ui'
import { useApi } from '../api'
export default function Optimized() {
  const t = useT(),
    api = useApi(),
    { estimateId: id } = useParams()
  return (
    <>
      <PageHeader title={t('costOptimized')} />
      <DisclaimerBanner estimate />
      <Resource load={() => api.savings({ id })}>
        {({ estimate: e, best, savings, schemes = [], medicines = [] }) => (
          <>
            <div className="two">
              <Card>
                <p>{t('Standard estimate', 'सामान्य अनुमान')}</p>
                <p>{e.lineItems?.[0]?.source}</p>
                <h2>
                  {money(e.low)} – {money(e.high)}
                </h2>
              </Card>
              <Card className="bg-teal-50">
                <p>
                  {import.meta.env.PROD
                    ? t('Hospital offer • first available date', 'अस्पताल का ऑफ़र • पहली उपलब्ध तारीख')
                    : t('Package on first available date • reference sample', 'पहली उपलब्ध तारीख का पैकेज')}
                </p>
                <h2>{best ? money(best.packagePrice) : t('No open slot', 'कोई खाली स्लॉट नहीं')}</h2>
              </Card>
            </div>
            {savings === null ? (
              <Alert>
                {t(
                  'Check package availability and inclusions before comparing costs. Savings are unknown.',
                  'पैकेज की उपलब्धता और सेवाएँ जाँचें। बचत तय नहीं है।',
                )}
              </Alert>
            ) : (
              <Alert>
                {t('Possible savings vs upper estimate', 'अधिकतम अनुमान से संभावित बचत')} ·{' '}
                {money(savings)}. {t('Check exclusions before comparing.', 'पैकेज में शामिल सेवाएँ जाँचें।')}
              </Alert>
            )}
            {e.caseId && (
              <Button variant="secondary" to={'/care/plans?caseId=' + e.caseId}>
                {t('Compare all eligible packages', 'सभी उपलब्ध पैकेज देखें')}
              </Button>
            )}
            <Scenario
              medicines={medicines}
              estimate={e}
              best={savings === null ? null : best}
              schemes={schemes}
            />
            {best && (
              <Button
                to={
                  '/care/plans?caseId=' +
                  e.caseId +
                  '&facilityId=' +
                  best.facilityId +
                  '&procedureId=' +
                  e.procedureId
                }
              >
                {t('View package', 'पैकेज देखें')}
              </Button>
            )}
          </>
        )}
      </Resource>
    </>
  )
}

function Scenario({ estimate, best, schemes, medicines }) {
  const t = useT()
  const extras =
    estimate.additionalExpenses
      ?.filter((x) => x.label.startsWith('Implant listed separately'))
      .reduce((sum, x) => sum + x.high, 0) || 0
  const base = best?.packagePrice ?? estimate.high + extras
  const [coverage, setCoverage] = useState('')
  const [medicine, setMedicine] = useState('')
  const [generic, setGeneric] = useState('')
  const [pack, select] = useState('')
  const item = medicines.find((x) => x.generic === pack)
  const total = Math.max(0, base - (+coverage || 0)) + (generic === '' ? +medicine || 0 : +generic)
  return (
    <Card className="stack">
      <h2>{t('Estimate your out-of-pocket cost', 'अपना संभावित खर्च देखें')}</h2>
      {extras > 0 && (
        <p>
          {t('Includes separately listed implant', 'अलग से सूचीबद्ध इम्प्लांट शामिल')} · {money(extras)} ·
          PM-JAY HBP 2022
        </p>
      )}
      {schemes.map((s) => (
        <p key={s.name}>
          {s.name} · {s.reason}
        </p>
      ))}
      <p>
        {t(
          'Use only confirmed coverage and pharmacist-checked prices for medicines outside the package. Blank fields assume no reduction.',
          'केवल पुष्टि की हुई सहायता और पैकेज से अलग दवाइयों की कीमत लिखें।',
        )}
      </p>
      <div className="row">
        {estimate.caseId && (
          <Button variant="secondary" to={'/intake/eligibility?caseId=' + estimate.caseId}>
            {t('Check schemes', 'योजनाएँ देखें')}
          </Button>
        )}
        <Button variant="secondary" to="/intake/generic">
          {t('Medicine prices', 'दवा की कीमत')}
        </Button>
      </div>
      {medicines.length > 0 && (
        <details className="stack">
          <summary className="cursor-pointer font-semibold">
            {t('Compare a historical Jan Aushadhi pack', 'जन औषधि पैक की पुरानी कीमत देखें')}
          </summary>
          <select
            className="control"
            aria-label="Medicine pack"
            value={pack}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">{t('Choose the exact prescribed pack', 'पर्चे का सही पैक चुनें')}</option>
            {medicines.map((m) => (
              <option key={m.generic} value={m.generic}>
                {m.generic}
              </option>
            ))}
          </select>
          {item && (
            <>
              <a className="underline" target="_blank" rel="noreferrer" href={item.url}>
                {item.brand}
              </a>
              <p>
                Indicative estimate · {money(item.price)} → {money(item.jan)} ·{' '}
                {t('Historical difference', 'पुराना अंतर')}{' '}
                {money(Math.round((item.price - item.jan) * 100) / 100)}
              </p>
              <p>
                {t(
                  'Check with your doctor and pharmacist. Enter current confirmed prices below.',
                  'डॉक्टर और फार्मासिस्ट से जाँचें। नीचे पुष्टि की गई वर्तमान कीमत लिखें।',
                )}
              </p>
            </>
          )}
        </details>
      )}
      {[
        [t('Confirmed package assistance (₹)', 'पुष्ट सहायता (₹)'), coverage, setCoverage],
        [t('Extra medicines (₹)', 'अतिरिक्त दवा (₹)'), medicine, setMedicine],
        [t('Approved alternative total (₹)', 'स्वीकृत विकल्प (₹)'), generic, setGeneric],
      ].map(([label, value, set]) => (
        <Input
          key={label}
          label={label}
          type="number"
          min="0"
          step="0.01"
          value={value}
          onChange={(e) => set(+e.target.value < 0 ? '' : e.target.value)}
        />
      ))}
      {+coverage > base ? (
        <p>{t('Coverage exceeds the package. Check the amount.', 'सहायता पैकेज से अधिक है। जाँचें।')}</p>
      ) : (
        <p>
          {t(
            'Indicative estimate from your inputs and package or upper estimate',
            'आपकी राशि और पैकेज या ऊपरी अनुमान से',
          )}{' '}
          · <b>{money(total)}</b>
          {medicine !== '' && generic !== '' && (
            <span>
              {' '}
              · {t('Medicine savings', 'दवा की बचत')}{' '}
              {money(Math.max(0, Math.round((medicine - generic) * 100) / 100))}
            </span>
          )}
        </p>
      )}
    </Card>
  )
}

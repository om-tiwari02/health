import { useSearchParams } from 'react-router-dom'
import { useState } from 'react'
import SchemeFields from '../components/SchemeFields'
import { screen, comparison } from '../../schemes'
import { useApp, useT } from '@base/context'
import { Card, PageHeader, Badge, Resource, Input, Select, money } from '@base/ui'
import { useApi } from '../api'
export default function Eligibility() {
  const t = useT(),
    api = useApi(),
    [params] = useSearchParams()
  return (
    <>
      <PageHeader
        title={t('intakeEligibility')}
        description={t(
          'Based on your answers. Eligibility has not been verified.',
          'आपके जवाबों पर आधारित शुरुआती जाँच। सरकारी स्वीकृति बाकी है।',
        )}
      />
      <Resource
        load={() => Promise.all([api.guide(params.get('caseId') || 'latest'), api.procedures()])}
      >
        {([data, procedures]) => (
          <Checker key={data.caseId || 'new'} {...data} procedures={procedures} />
        )}
      </Resource>
      <details className="rounded-xl bg-teal-50 p-4">
        <summary className="cursor-pointer font-semibold">
          {t(
            'Bhopal hospitals on the MP HRP specialty list',
            'मध्य प्रदेश की HRP विशेषता सूची में भोपाल के अस्पताल',
          )}
        </summary>
        <p>
          {t(
            'This state list is specific to HRP. Confirm current participation and your exact package with the hospital and PM-JAY.',
            'यह राज्य सूची केवल HRP के लिए है। वर्तमान भागीदारी और अपने पैकेज की पुष्टि अस्पताल और PM-JAY से करें।',
          )}
        </p>
        <ul className="list-disc ml-5">
          {[
            'Chirayu Medical College and Hospital',
            'JK Hospital',
            'People’s Hospital, Bhanpur',
            'RKDF Medical College Hospital and Research Centre',
            'Mahaveer Institute of Medical Science and Research Centre',
            'Ashaniketan Hospital',
            'Metrocity Bhopal',
          ].map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
        <a
          className="underline text-teal-800"
          href="https://ayushmanbharat.mp.gov.in/uploads/media/List_of_HRPs_Empaneled_Hospital.pdf#page=1"
          target="_blank"
          rel="noreferrer"
        >
          {t('MP Ayushman Bharat • entries 10–16', 'मध्य प्रदेश आयुष्मान भारत • प्रविष्टियाँ 10–16')}
        </a>
      </details>
    </>
  )
}

function Checker({ caseId, screening, procedureId, procedures, guides }) {
  const { lang, t } = useApp()
  const [values, set] = useState(screening)
  const [proc, choose] = useState(procedureId)
  const results = screen({ ...values, procedureId: proc }, lang)
  const guide = guides.find((x) => x.procedureId === proc)
  return (
    <>
      <Card className="stack">
        <h2>
          {caseId
            ? t('Check your saved case', 'सहेजा हुआ केस जाँचें') + ' · ' + caseId.slice(-8)
            : t('Check without saving', 'बिना सहेजे जाँचें')}
        </h2>
        <p>
          {t(
            'Changes here stay on this screen. Never enter ID or bank numbers.',
            'यहाँ बदलाव सहेजे नहीं जाते। पहचान या बैंक नंबर न लिखें।',
          )}
        </p>
        <Select
          name="procedureId"
          label={t('procedure')}
          value={proc}
          onChange={(e) => choose(e.target.value)}
          options={[
            { value: '', label: t('General eligibility', 'सामान्य पात्रता') },
            ...procedures.map((p) => ({ value: p.procedureId, label: p.name })),
          ]}
        />
        <SchemeFields values={values} set={set} procedureId={proc} />
      </Card>
      <h2>{t('Benefits and next steps', 'लाभ और अगले कदम')}</h2>
      {results.map((s) => (
        <Card className="stack" key={s.name}>
          <div className="row justify-between">
            <h2>{s.name}</h2>
            <Badge>{s.status}</Badge>
          </div>
          <p>{s.reason}</p>
          {s.grant && (
            <strong>
              {t('Indicative estimate • JSY cash assistance', 'सांकेतिक अनुमान • जेएसवाई नकद सहायता')} ·{' '}
              {money(s.grant)}
            </strong>
          )}
          {s.benefit && <p>{s.benefit}</p>}
          {s.documents && (
            <div className="rounded-xl bg-slate-50 p-4">
              <b>{t('What to prepare', 'क्या तैयारी करें')}</b>
              <p>{s.documents}</p>
            </div>
          )}
          <div className="row">
            {s.source && (
              <a
                className="underline text-teal-800"
                href={s.source}
                target="_blank"
                rel="noreferrer"
              >
                {t('Official rules', 'सरकारी नियम')} ↗
              </a>
            )}
            {s.portal && (
              <>
                <a
                  className="underline text-teal-800"
                  href={s.portal}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t('Verify or apply', 'जाँचें या आवेदन करें')} ↗
                </a>
                <a href="tel:14555">14555</a>
              </>
            )}
          </div>
          {s.kind === 'pmjay' && !values.setting && (
            <p>
              {t(
                'Choose the type of care above to check possible bill savings.',
                'बिल की संभावित बचत देखने के लिए ऊपर इलाज का प्रकार चुनें।',
              )}
            </p>
          )}
          {s.scenario && proc && <Savings key={proc} guide={guide} pmjay={s.kind === 'pmjay'} />}
        </Card>
      ))}
      <a
        className="underline text-teal-800"
        target="_blank"
        rel="noreferrer"
        href="https://cmhelpline.mp.gov.in/KnowYourEntitleGrid.aspx?pointvalue=0&amp;status=BySchemeFor"
      >
        {t('More Madhya Pradesh schemes', 'मध्य प्रदेश की अन्य योजनाएँ')} ↗
      </a>
    </>
  )
}
function Savings({ guide, pmjay }) {
  const t = useT()
  const [quote, setQuote] = useState(''),
    [remaining, setRemaining] = useState('0')
  const range = comparison({ guide, quote, remaining, pmjay })
  return (
    <aside className="stack rounded-xl p-4 bg-teal-50">
      <h2>{t('Possible savings if approved', 'स्वीकृति मिलने पर संभावित बचत')}</h2>
      <p>
        {t(
          'Compare the same services only. ₹0 payable assumes full cashless approval. Confirm included services and any extra charges first.',
          'केवल समान सेवाओं की तुलना करें। ₹0 देय का अर्थ है कि पूरा पैकेज कैशलेस स्वीकृत हो। सेवाओं और अतिरिक्त शुल्क की पुष्टि करें।',
        )}
      </p>
      <div className="two">
        <Input
          name="quote"
          type="number"
          min="1"
          step="0.01"
          value={quote}
          onChange={(e) => setQuote(e.target.value)}
          label={t('Your self-pay quote (₹)', 'बिना योजना की कीमत (₹)')}
        />
        <Input
          name="payable"
          type="number"
          min="0"
          step="0.01"
          value={remaining}
          onChange={(e) => setRemaining(e.target.value)}
          label={t('Payable after assistance (₹)', 'सहायता के बाद देय (₹)')}
        />
      </div>
      {!quote && guide && (
        <a className="underline" target="_blank" rel="noreferrer" href={guide.url}>
          {guide.source} · {money(guide.low)} – {money(guide.high)} ↗
        </a>
      )}
      <div aria-live="polite">
        {range ? (
          <>
            <strong>
              {t('Indicative estimate', 'सांकेतिक अनुमान')} · {money(range.low)}
              {range.high !== range.low ? ' – ' + money(range.high) : ''}
            </strong>
            <p>
              {quote
                ? t('Based on your entries.', 'आपकी दी हुई राशि के आधार पर।')
                : t(
                    'Based on a Bhopal price guide and your payable amount.',
                    'भोपाल की प्रकाशित दर और आपकी देय राशि पर आधारित।',
                  )}
            </p>
          </>
        ) : (
          <p>
            {t(
              'Enter comparable self-pay and payable amounts to see an estimate.',
              'अनुमान के लिए बिना योजना की कीमत और देय राशि जाँचें।',
            )}
          </p>
        )}
      </div>
    </aside>
  )
}

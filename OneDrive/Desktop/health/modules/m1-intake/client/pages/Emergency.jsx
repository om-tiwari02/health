import directory from '../../emergency.json'
import { useApp } from '@base/context'
import { emergencyText } from '../../../../base/shared/safety'
export default function Emergency() {
  const { lang, t } = useApp()
  return (
    <>
      <section role="alert" className="rounded-2xl bg-red-800 text-white p-7 stack">
        <h1>{emergencyText[lang]}</h1>
        <a
          className="bg-white text-red-800 p-4 text-center rounded-xl font-bold text-xl"
          href="tel:112"
        >
          {t('Call 112 now', 'अभी 112 पर कॉल करें')}
        </a>
        <p>
          {t(
            'This screen cannot diagnose you. Seek emergency medical help immediately.',
            'यह निदान नहीं है। तुरंत आपातकालीन चिकित्सा सहायता लें।',
          )}
        </p>
        <a
          className="underline"
          href="https://www.google.com/maps/search/?api=1&amp;query=hospital+emergency+department+near+me"
        >
          {t('Search nearby emergency departments on Maps', 'Maps पर नज़दीकी आपातकालीन विभाग खोजें')}
        </a>
        <a
          className="underline"
          href="https://www.mha.gov.in/emergency-response-support-system-erss"
        >
          India • Emergency Response Support System
        </a>
      </section>
      <section className="card stack">
        <h2>{t('Bhopal emergency departments', 'भोपाल में आपातकालीन विभाग')}</h2>
        <p>
          {t(
            'Hospital websites • availability and travel times are unknown. Follow emergency dispatch instructions.',
            'अस्पताल की वेबसाइटें • उपलब्धता और यात्रा समय की पुष्टि नहीं है। आपात सेवा के निर्देश मानें।',
          )}
        </p>
        {directory.map((f) => (
          <div key={f.name}>
            <a className="font-bold text-teal-800 underline" href={f.url}>
              {f.name}
            </a>
            <p>{f.area}</p>
          </div>
        ))}
      </section>
    </>
  )
}

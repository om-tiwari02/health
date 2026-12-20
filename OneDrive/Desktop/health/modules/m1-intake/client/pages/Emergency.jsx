import { useT } from '@base/context'
import { Card, Badge, Resource } from '@base/ui'
import { useApi } from '../api'
// TODO(M1): Show verified nearby emergency services.
export default function Emergency() {
  const t = useT(),
    api = useApi()
  return (
    <>
      <div className="rounded-2xl bg-red-700 text-white p-7 stack">
        <h1>{t('intakeEmergency')}</h1>
        {t(
          'Demo only. For a real emergency, contact local emergency services now. Do not rely on this list.',
          'केवल डेमो। आपातकाल में तुरंत स्थानीय आपात सेवा से संपर्क करें। इस सूची पर निर्भर न रहें।',
        )}
      </div>
      <Resource load={() => api.emergency({ lat: 23.24, lng: 77.4 })}>
        {(list) =>
          list.map((f) => (
            <Card key={f.facilityId} className="row justify-between">
              <div>
                <h2>{f.name}</h2>
                <p>{f.area}, Bhopal</p>
              </div>
              <Badge>{f.km} km</Badge>
            </Card>
          ))
        }
      </Resource>
    </>
  )
}

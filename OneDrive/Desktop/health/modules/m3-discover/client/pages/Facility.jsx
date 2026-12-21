import DirectoryLinks from '../components/DirectoryLinks'
import { useSearchParams, useParams } from 'react-router-dom'
import { useT } from '@base/context'
import {
  Card,
  Button,
  PageHeader,
  Badge,
  Alert,
  DisclaimerBanner,
  Resource,
  money,
  useAction,
} from '@base/ui'
import { useApi } from '../api'
export default function Facility() {
  const t = useT(),
    api = useApi(),
    { id } = useParams(),
    [params] = useSearchParams()
  const { run, busy, feedback, result } = useAction()
  return (
    <>
      <PageHeader title={t('discoverFacility')} />
      <Resource load={() => api.detail({ ...Object.fromEntries(params), id })}>
        {(f) =>
          f.directory ? (
            <Card className="stack">
              <h1>{f.name}</h1>
              <p>
                {f.area}, Bhopal · {f.km} km
              </p>
              <Badge>{f.category}</Badge>
              <p>{f.specialties.join(', ')}</p>
              <DirectoryLinks facility={f} />
              {f.open && (
                <Button
                  to={
                    '/care/plans?' +
                    new URLSearchParams({
                      facilityId: f.facilityId,
                      caseId: params.get('caseId') || '',
                      procedureId: params.get('procedureId') || '',
                    })
                  }
                >
                  {t('View package slots', 'पैकेज स्लॉट देखें')}
                </Button>
              )}
              {f.routing && (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault()
                    run(() =>
                      api.directions({
                        facilityId: f.facilityId,
                        lat: params.get('lat') || 23.23,
                        lng: params.get('lng') || 77.41,
                        consent: true,
                      }),
                    )
                  }}
                >
                  <label>
                    <input type="checkbox" required name="routeConsent" />{' '}
                    {t(
                      'Share the approximate map origin and this hospital with the OSRM routing service.',
                      'अनुमानित स्थान और अस्पताल को सार्वजनिक OSRM सेवा के साथ साझा करें।',
                    )}
                  </label>
                  <Button type="submit" disabled={busy}>
                    {t('Get driving estimate', 'सड़क दूरी और समय देखें')}
                  </Button>
                  {feedback}
                  {result && (
                    <p>
                      {result.km} km · {result.minutes}{' '}
                      {t('min by road. Traffic excluded.', 'मिनट, ट्रैफ़िक शामिल नहीं।')}
                    </p>
                  )}
                  <small>
                    OSRM ·{' '}
                    <a className="underline" href="https://www.openstreetmap.org/copyright">
                      © OpenStreetMap contributors
                    </a>
                  </small>
                </form>
              )}
              {!f.verified && (
                <Alert>
                  {t(
                    'Confirm department, rates, availability and scheme participation with the hospital. CareNav has no booking feed for this listing.',
                    'विभाग, दरें, उपलब्धता और योजना की पुष्टि अस्पताल से करें। यहाँ ऑनलाइन बुकिंग उपलब्ध नहीं है।',
                  )}
                </Alert>
              )}
            </Card>
          ) : (
            <Card className="stack">
              <h1>{f.name}</h1>
              <p>
                {f.area}, Bhopal · {f.km} km · ★ {f.rating}
              </p>
              <div className="row">
                <Badge>{f.category}</Badge>
                {f.ayushmanEmpanelled && <Badge>Ayushman</Badge>}
              </div>
              <h2>{f.specialties.join(', ')}</h2>
              <p>{f.services.join(' · ')}</p>
              <h2>
                {f.low == null
                  ? t('Ask for a quote', 'कीमत पूछें')
                  : money(f.low) + ' – ' + money(f.high)}
              </h2>
              <DisclaimerBanner estimate />
              {f.open ? (
                <Button
                  to={
                    '/care/plans?facilityId=' +
                    f.facilityId +
                    '&caseId=' +
                    encodeURIComponent(params.get('caseId') || '') +
                    '&procedureId=' +
                    encodeURIComponent(params.get('procedureId') || '')
                  }
                >
                  {t('View package slots', 'पैकेज स्लॉट देखें')}
                </Button>
              ) : (
                <Alert>{t('No open slots', 'कोई खाली स्लॉट नहीं')}</Alert>
              )}
            </Card>
          )
        }
      </Resource>
    </>
  )
}

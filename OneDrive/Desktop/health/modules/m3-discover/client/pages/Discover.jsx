import { useMocks } from '@base/http'
import DirectoryLinks from '../components/DirectoryLinks'
import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useT } from '@base/context'
import {
  Card,
  Button,
  PageHeader,
  Input,
  Select,
  Badge,
  Tabs,
  EmptyState,
  DisclaimerBanner,
  Resource,
  formData,
  money,
} from '@base/ui'
import { useApi } from '../api'
import Location from '@base/ui/Location'
import Map from '../components/Map'
export default function Discover() {
  const t = useT(),
    api = useApi(),
    [params, change] = useSearchParams(),
    [view, setView] = useState('list'),
    [filters, set] = useState({}),
    [ids, select] = useState([])
  const caseId = params.get('caseId') || ''
  const [location, locate] = useState({ lat: 23.23, lng: 77.41 })
  const procedureId = params.get('procedureId') || ''
  const mock = useMocks()
  const directory = import.meta.env.PROD || (!mock && params.get('mode') !== 'demo')
  const mode = directory ? 'directory' : 'demo'
  const loadFacilities = useCallback(
    () => api.list({ ...location, caseId, procedureId, mode }),
    [api, location, caseId, procedureId, mode],
  )
  const query = new URLSearchParams({
    mode,
    caseId,
    procedureId,
    ...location,
    ...filters,
  }).toString()
  const all = { label: t('Any', 'सभी'), value: '' }
  function results(list) {
    const matches = list.filter(
      (f) =>
        (!filters.q || (f.name + ' ' + f.area).toLowerCase().includes(filters.q.toLowerCase())) &&
        (!filters.specialty || f.specialties.includes(filters.specialty)) &&
        (!filters.distance || f.km <= +filters.distance) &&
        (!filters.maxCost || (f.low ?? f.rateCard?.price ?? Infinity) <= +filters.maxCost) &&
        (!filters.service || f.services.includes(filters.service)) &&
        (!filters.available || f.open),
    )
    return (
      <>
        <Card>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              set(formData(e))
              select([])
            }}
            onReset={() => set({})}
          >
            <div className="grid sm:grid-cols-3 gap-4">
              <Input
                label={t('Hospital or area', 'अस्पताल या क्षेत्र')}
                name="q"
                placeholder="Bhopal"
              />
              <Select
                label={t('Specialty', 'विशेषता')}
                name="specialty"
                options={[all, ...new Set(list.flatMap((f) => f.specialties))]}
                disabled={!!caseId || !!procedureId}
              />
              <Input
                type="number"
                min="0"
                label={t('Distance (km)', 'दूरी (किमी)')}
                name="distance"
              />
              {(!directory || list.some((f) => f.verified)) && (
                <>
                  <Input
                    label={t('Max cost (₹)', 'अधिकतम खर्च (₹)')}
                    name="maxCost"
                    type="number"
                    min="0"
                  />
                  {!directory && (
                    <Select
                      label={t('Services', 'सेवाएँ')}
                      name="service"
                      options={[all, 'Parking', 'Lab', 'Pharmacy']}
                    />
                  )}
                  <Select
                    name="available"
                    label={t('Availability', 'उपलब्धता')}
                    options={[all, { value: 'yes', label: t('Open slots', 'खाली स्लॉट') }]}
                  />
                </>
              )}
            </div>
            <div className="row">
              <Button type="submit">{t('Search', 'खोजें')}</Button>
              <Button type="reset" variant="secondary">
                {t('Reset', 'रीसेट')}
              </Button>
            </div>
          </form>
        </Card>
        <div className="row justify-between">
          <Tabs
            value={view}
            onChange={setView}
            options={[
              { value: 'list', label: t('List', 'सूची') },
              { value: 'map', label: t('Map', 'नक्शा') },
            ]}
          />
          {ids.length >= 2 ? (
            <Button to={'/discover/compare?ids=' + ids.join(',') + '&' + query}>
              {t('discoverCompare')} ({ids.length})
            </Button>
          ) : (
            <p>{t('Select 2–4 to compare', 'तुलना के लिए 2–4 चुनें')}</p>
          )}
        </div>
        {!matches.length ? (
          <EmptyState />
        ) : view === 'map' ? (
          <Map list={matches} query={query} />
        ) : (
          <div className="two">
            {matches.map((f) => (
              <Card key={f.facilityId} className="stack">
                <div>
                  <h2>{f.name}</h2>
                  <p>
                    {f.area} · {f.km} km{' '}
                    {directory ? '' : '· ★ ' + f.rating + ' (synthetic sample)'}
                  </p>
                </div>
                <div className="row">
                  <Badge>{f.category}</Badge>
                  {f.ayushmanEmpanelled && <Badge>Ayushman</Badge>}
                  {directory ? (
                    <Badge>{t('Published listing', 'प्रकाशित सूची')}</Badge>
                  ) : (
                    !f.verified && <Badge tone="amber">{t('Unverified', 'असत्यापित')}</Badge>
                  )}
                </div>
                {f.withinBudget != null && (
                  <p>
                    {f.withinBudget ? t('Within budget', 'बजट में') : t('Above budget', 'बजट से अधिक')}
                  </p>
                )}
                <p>{f.specialties.join(', ')}</p>
                {directory ? (
                  <DirectoryLinks facility={f} />
                ) : (
                  <b>
                    {f.low == null
                      ? t('Ask for a quote', 'कीमत पूछें')
                      : money(f.low) + ' – ' + money(f.high)}{' '}
                    · {f.open ? t('Open slot', 'खाली स्लॉट') : t('No matching offer', 'कोई ऑफ़र नहीं')}
                  </b>
                )}
                <div className="row justify-between mt-auto">
                  <label>
                    <input
                      type="checkbox"
                      checked={ids.includes(f.facilityId)}
                      disabled={ids.length === 4 && !ids.includes(f.facilityId)}
                      onChange={(e) =>
                        select(
                          e.target.checked
                            ? [...ids, f.facilityId]
                            : ids.filter((i) => i !== f.facilityId),
                        )
                      }
                    />{' '}
                    {t('discoverCompare')}
                  </label>
                  <Button
                    variant="secondary"
                    to={'/discover/facility/' + f.facilityId + '?' + query}
                  >
                    {t('Details', 'विवरण')}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </>
    )
  }
  return (
    <>
      <PageHeader title={t('discoverDiscover')} description="Bhopal">
        <Button to={'/discover/recommend?' + query}>{t('discoverRecommend')}</Button>
      </PageHeader>
      {import.meta.env.DEV && !mock && (
        <div className="row">
          {['directory', 'demo'].map((m) => (
            <Button
              key={m}
              variant={m === mode ? 'primary' : 'secondary'}
              onClick={() => {
                set({})
                select([])
                change({ ...Object.fromEntries(params), mode: m })
              }}
            >
              {m === 'directory'
                ? t('Bhopal directory', 'भोपाल सूची')
                : t('Hospital packages', 'अस्पताल पैकेज')}
            </Button>
          ))}
        </div>
      )}
      {directory ? (
        <p>
          {t(
            'Published locations and departments. Confirm services directly. Distances are straight-line estimates. Directions and public reviews open in Google Maps.',
            'स्थान और विभाग प्रकाशित स्रोतों से हैं। सेवाओं की पुष्टि करें। सीधी दूरी अनुमानित है। रास्ते और समीक्षाएँ Google Maps में खुलेंगी।',
          )}
        </p>
      ) : (
        <DisclaimerBanner estimate />
      )}
      <Location onChange={locate} />
      <Resource key={mode} load={loadFacilities}>
        {results}
      </Resource>
    </>
  )
}

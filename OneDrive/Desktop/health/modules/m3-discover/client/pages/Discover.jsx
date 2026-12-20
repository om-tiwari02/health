import { useState } from 'react'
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
} from '@base/ui'
import { useApi } from '../api'
import { moneyM3 } from '../utils'
// TODO(M3): Replace local list filters with geolocated catalog queries.
import Map from '../components/Map'
export default function Discover() {
  const t = useT(),
    api = useApi(),
    [params] = useSearchParams(),
    [view, setView] = useState('list'),
    [filters, set] = useState({}),
    [ids, select] = useState([])
  const caseId = params.get('caseId') || ''
  const all = { label: t('Any', 'सभी'), value: '' }
  function results(list) {
    const matches = list.filter(
      (f) =>
        (!filters.q || (f.name + ' ' + f.area).toLowerCase().includes(filters.q.toLowerCase())) &&
        (!filters.specialty || f.specialties.includes(filters.specialty)) &&
        (!filters.distance || f.km <= +filters.distance) &&
        (!filters.maxCost || f.low <= +filters.maxCost) &&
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
              />
              <Input
                type="number"
                min="0"
                label={t('Distance (km)', 'दूरी (किमी)')}
                name="distance"
              />
              <Input
                label={t('Max cost (₹)', 'अधिकतम खर्च (₹)')}
                name="maxCost"
                type="number"
                min="0"
              />
              <Select
                label={t('Services', 'सेवाएँ')}
                name="service"
                options={[all, 'Parking', 'Lab', 'Pharmacy']}
              />
              <Select
                name="available"
                label={t('Availability', 'उपलब्धता')}
                options={[all, { value: 'yes', label: t('Open slots', 'खाली स्लॉट') }]}
              />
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
            <Button
              to={
                '/discover/compare?ids=' + ids.join(',') + '&caseId=' + encodeURIComponent(caseId)
              }
            >
              {t('discoverCompare')} ({ids.length})
            </Button>
          ) : (
            <p>{t('Select 2–4 to compare', 'तुलना के लिए 2–4 चुनें')}</p>
          )}
        </div>
        {!matches.length ? (
          <EmptyState />
        ) : view === 'map' ? (
          <Map list={matches} />
        ) : (
          <div className="two">
            {matches.map((f) => (
              <Card key={f.facilityId} className="stack">
                <div>
                  <h2>{f.name}</h2>
                  <p>
                    {f.area !== null && f.area !== undefined ? f.area : t('Not available', 'उपलब्ध नहीं')} ·
                    {f.km !== null && f.km !== undefined ? f.km + ' km' : t('Not available', 'उपलब्ध नहीं')} ·
                    ★ {f.rating !== null && f.rating !== undefined ? f.rating : t('Not available', 'उपलब्ध नहीं')}
                  </p>
                </div>
                <div className="row">
                  <Badge>{f.category !== null && f.category !== undefined ? f.category : t('Not available', 'उपलब्ध नहीं')}</Badge>
                  {f.ayushmanEmpanelled === true && <Badge>Ayushman</Badge>}
                  {f.verified === false && <Badge tone="amber">{t('Unverified', 'असत्यापित')}</Badge>}
                  <Badge tone={f.dataSource === 'synthetic-demo' ? 'mint' : 'slate'}>{f.dataSource === 'synthetic-demo' ? t('Demo', 'डेमो') : t('OSM', 'ओपन स्ट्रीट मैप')}</Badge>
                </div>
                <p>{f.specialties && f.specialties.length > 0 ? f.specialties.join(', ') : t('Not available', 'उपलब्ध नहीं')}</p>
                <b>
                  {moneyM3(f.low)} – {moneyM3(f.high)} ·{' '}
                  {f.open === true ? t('Open slot', 'खाली स्लॉट') : f.open === false ? t('Full', 'भरा हुआ') : t('Not available', 'उपलब्ध नहीं')}
                </b>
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
                    to={
                      '/discover/facility/' + f.facilityId + '?caseId=' + encodeURIComponent(caseId)
                    }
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
        <Button to={'/discover/recommend?caseId=' + encodeURIComponent(caseId)}>
          {t('discoverRecommend')}
        </Button>
      </PageHeader>
      <DisclaimerBanner estimate />
      <Resource load={() => api.list({ lat: 23.23, lng: 77.41, caseId, ...filters })}>
        {results}
      </Resource>
    </>
  )
}

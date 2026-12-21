import { useMocks } from '@base/http'
import { useCallback, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, Resource } from '@base/ui'
import { useApi } from '../api'
export default function Recommend() {
  const t = useT(),
    api = useApi(),
    [params] = useSearchParams(),
    [weights, set] = useState({ cost: 60, distance: 40, rating: 50, availability: 50 }),
    [applied, apply] = useState(weights)
  const mock = useMocks()
  const directory = import.meta.env.PROD || (!mock && params.get('mode') !== 'demo')
  const mode = directory ? 'directory' : 'demo'
  const query = new URLSearchParams({ ...Object.fromEntries(params), mode })
  const loadRanking = useCallback(
    () => api.rank({ ...Object.fromEntries(params), mode, weights: applied }),
    [api, params, applied, mode],
  )
  const render = (list) =>
    !list.length ? (
      <Card>
        {t('No matches. Check other facilities directly.', 'कोई मिलान नहीं। अस्पताल से सीधे पूछें।')}
      </Card>
    ) : (
      list.map((f, i) => (
        <Card key={f.facilityId}>
          <Link to={'/discover/facility/' + f.facilityId + '?' + query}>
            <h2>
              {i + 1}. {f.name}
            </h2>
          </Link>
          {directory && f.open && (
            <p>
              {t('Hospital offer from', 'अस्पताल के ऑफ़र')} ₹{f.low}
            </p>
          )}
          {directory && f.rating && (
            <p>
              ★ {f.rating} · {f.reviewCount} {t('patients', 'मरीज़')}
            </p>
          )}
          <p>
            {t('Why?', 'क्यों?')} {f.why}
          </p>
        </Card>
      ))
    )
  return (
    <>
      <PageHeader
        title={t('discoverRecommend')}
        description={
          directory
            ? t(
                params.get('caseId') || params.get('procedureId')
                  ? 'Lowest matching hospital offers first, then other listings by distance.'
                  : 'Ordered by straight-line distance. Prices are shown only for matching hospital offers.',
                'केस या प्रक्रिया के लिए पहले कम कीमत के ऑफ़र, फिर दूरी के क्रम में।',
              )
            : t(
                'Higher weights give a factor more importance. Data is synthetic.',
                'अधिक अंक से प्राथमिकता बढ़ती है। डेटा नमूना है।',
              )
        }
      />
      {!directory && (
        <Card>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              apply(weights)
            }}
          >
            <div className="two">
              {Object.keys(weights).map((k, i) => (
                <label key={k} className="capitalize">
                  {t(k, ['खर्च', 'दूरी', 'रेटिंग', 'उपलब्धता'][i])} · {weights[k]}
                  <input
                    className="block w-full"
                    type="range"
                    value={weights[k]}
                    onChange={(e) => set({ ...weights, [k]: Number(e.target.value) })}
                  />
                </label>
              ))}
            </div>
            <Button type="submit">{t('Apply preferences', 'प्राथमिकताएँ लागू करें')}</Button>
          </form>
        </Card>
      )}
      <Resource key={JSON.stringify(applied)} load={loadRanking}>
        {render}
      </Resource>
    </>
  )
}

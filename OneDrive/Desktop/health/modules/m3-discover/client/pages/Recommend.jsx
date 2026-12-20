import { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useT } from '@base/context'
import { Card, Button, PageHeader, Resource, useAction } from '@base/ui'
import { useApi } from '../api'
// TODO(M3): Use saved preferences and explain rankings.
export default function Recommend() {
  const t = useT(),
    api = useApi(),
    [params] = useSearchParams(),
    [weights, set] = useState({ cost: 60, distance: 40, rating: 50, availability: 50 }),
    { run, feedback, result } = useAction()
  const body = { caseId: params.get('caseId') || 'C101', weights }
  const render = (list) =>
    list.map((f, i) => (
      <Card key={f.facilityId}>
        <Link to={'/discover/facility/' + f.facilityId}>
          <h2>
            {i + 1}. {f.name}
          </h2>
        </Link>
        <p>
          {t('Why?', 'क्यों?')} {f.why || t('Not available', 'उपलब्ध नहीं')}
        </p>
      </Card>
    ))
  return (
    <>
      <PageHeader
        title={t('discoverRecommend')}
        description={t('Sample ranking is fixed for this demo.', 'डेमो में क्रम तय है।')}
      />
      <Card>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            run(() => api.rank(body))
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
      {feedback}
      {result ? render(result) : <Resource load={() => api.rank(body)}>{render}</Resource>}
    </>
  )
}

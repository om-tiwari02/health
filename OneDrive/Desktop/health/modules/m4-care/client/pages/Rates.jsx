import { useT } from '@base/context'
import { Card, Button, PageHeader, Input, Toast, Resource, formData, useAction } from '@base/ui'
import { useApi } from '../api'
// TODO(M4): Edit facility rate cards.
export default function Rates() {
  const t = useT(),
    api = useApi(),
    { run, feedback, result } = useAction()
  return (
    <>
      <PageHeader title={t('careRates')} />
      <Resource load={() => api.rates()}>
        {(rates) => (
          <Card>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                const data = formData(e)
                run(() => api.rate(data))
              }}
            >
              {Object.entries(rates).map(([name, price]) => (
                <Input
                  key={name}
                  label={name + ' (₹)'}
                  name={name}
                  type="number"
                  min="0"
                  defaultValue={price}
                  required
                />
              ))}
              <Button type="submit">{t('save')}</Button>
              {feedback}
              {result && <Toast>{t('Demo rates updated', 'डेमो दरें बदली गईं')}</Toast>}
            </form>
          </Card>
        )}
      </Resource>
    </>
  )
}

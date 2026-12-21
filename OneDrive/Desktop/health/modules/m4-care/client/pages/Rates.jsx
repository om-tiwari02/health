import { useT } from '@base/context'
import { Card, Button, PageHeader, Input, Toast, Resource, formData, useAction } from '@base/ui'
import { useApi } from '../api'
export default function Rates() {
  const t = useT(),
    api = useApi(),
    { run, feedback, result } = useAction()
  return (
    <>
      <PageHeader title={t('careRates')} />
      <Resource load={() => Promise.all([api.rates(), api.hospital()])}>
        {([rates, { procedures }]) => (
          <Card>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                const data = formData(e)
                run(() => api.rate(data))
              }}
            >
              {procedures.map(({ name }) => (
                <Input
                  key={name}
                  label={name + ' (₹)'}
                  name={name}
                  type="number"
                  min="1"
                  defaultValue={rates[name]}
                />
              ))}
              <Button type="submit">{t('save')}</Button>
              {feedback}
              {result && <Toast>{t('Rates updated', 'दरें बदली गईं')}</Toast>}
            </form>
          </Card>
        )}
      </Resource>
    </>
  )
}

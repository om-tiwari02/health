import { useState } from 'react'
import { useT } from '@base/context'
import { Card, Button, PageHeader, Input, Table, Resource, formData, useAction } from '@base/ui'
import { useApi } from '../api'
export default function Reminders() {
  const t = useT(),
    api = useApi(),
    { run, feedback } = useAction(),
    [added, set] = useState([])
  return (
    <>
      <PageHeader title={t('careReminders')} />
      <Card>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const data = formData(e)
            e.currentTarget.reset()
            run(
              () => api.remind(data),
              (r) => set([...added, r]),
            )
          }}
        >
          <div className="two">
            <Input name="title" label={t('Reminder', 'अनुस्मारक')} required />
            <Input name="date" label={t('date')} type="date" required />
          </div>
          <Button type="submit">{t('add')}</Button>
        </form>
      </Card>
      {feedback}
      <Resource load={() => api.reminders()}>
        {(list) => (
          <Card>
            <Table
              headers={[t('careReminders'), t('date')]}
              rows={[...list, ...(api.mock ? added : [])].map((r) => [
                r.title,
                r.date +
                  (r.date === new Date(Date.now() + 19800000).toISOString().slice(0, 10)
                    ? ' • ' + t('Today', 'आज')
                    : ''),
              ])}
            />
          </Card>
        )}
      </Resource>
    </>
  )
}

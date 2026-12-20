import { useState } from 'react'
import { useT } from '@base/context'
import {
  Card,
  Button,
  PageHeader,
  Input,
  Select,
  Table,
  Resource,
  formData,
  useAction,
  money,
} from '@base/ui'
import { useApi } from '../api'
// TODO(M4): Validate discounted slot prices.
import procedures from '../../mocks/procedures.json'
export default function Slots() {
  const t = useT(),
    api = useApi(),
    [added, set] = useState([]),
    { run, feedback } = useAction()
  return (
    <>
      <PageHeader title={t('careSlots')} description="Lakeview Trust Hospital" />
      <Card>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const data = formData(e)
            run(
              () => api.addSlot(data),
              (s) => set([...added, s]),
            )
          }}
        >
          <Select
            label={t('procedure')}
            name="procedureId"
            options={procedures.map((p) => ({ label: p.name, value: p.procedureId }))}
          />
          <div className="two">
            <Input name="date" type="date" required label={t('date')} />
            <Input
              type="number"
              min="1"
              name="packagePrice"
              required
              label={t('Discounted package price (₹)', 'रियायती पैकेज कीमत (₹)')}
            />
          </div>
          <Button type="submit">{t('Add slot', 'स्लॉट जोड़ें')}</Button>
        </form>
      </Card>
      {feedback}
      <Resource load={() => api.slots({ facilityId: 'F1' })}>
        {(list) => (
          <Card>
            <Table
              headers={[t('procedure'), t('date'), t('Price', 'कीमत'), t('status')]}
              rows={[...list, ...added].map((s) => [
                procedures.find((p) => p.procedureId === s.procedureId)?.name,
                s.date,
                money(s.packagePrice),
                s.status,
              ])}
            />
          </Card>
        )}
      </Resource>
    </>
  )
}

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

export default function Slots() {
  const api = useApi()
  return (
    <Resource load={() => api.hospital()}>
      {({ procedures }) => <ManageSlots procedures={procedures} />}
    </Resource>
  )
}
function ManageSlots({ procedures }) {
  const t = useT(),
    api = useApi(),
    [added, set] = useState([]),
    { run, feedback } = useAction()
  return (
    <>
      <PageHeader title={t('careSlots')} />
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
          <div className="two">
            <Input
              name="floorPrice"
              min="1"
              type="number"
              label={t('Lowest authorized offer (₹, optional)', 'न्यूनतम स्वीकृत ऑफ़र (₹, वैकल्पिक)')}
            />
            <p>
              {t(
                'Matching patients receive this price automatically. Leave blank to keep the posted price.',
                'मिलान पर यह कीमत लागू होगी। मूल कीमत के लिए खाली छोड़ें।',
              )}
            </p>
            <Input name="inclusions" label={t('Includes (comma separated)', 'शामिल सेवाएँ')} />
            <Input name="exclusions" label={t('Excludes (comma separated)', 'अतिरिक्त सेवाएँ')} />
          </div>
          <Button type="submit">{t('Add slot', 'स्लॉट जोड़ें')}</Button>
        </form>
      </Card>
      {feedback}
      <Resource load={() => api.slots()}>
        {(list) => (
          <Card>
            <Table
              headers={[
                t('procedure'),
                t('date'),
                t('Price', 'कीमत'),
                t('status'),
                t('Availability', 'उपलब्धता'),
              ]}
              rows={[...list, ...(api.mock ? added : [])].map((s) => [
                procedures.find((p) => p.procedureId === s.procedureId)?.name,
                s.date,
                money(s.packagePrice),
                s.status,
                s.status === 'booked' || api.mock ? (
                  '—'
                ) : (
                  <Button
                    key={s.slotId}
                    variant="secondary"
                    onClick={() =>
                      run(() => api.changeSlot(s.slotId, s.status === 'open' ? 'closed' : 'open'))
                    }
                  >
                    {s.status === 'open' ? t('Close', 'बंद करें') : t('Reopen', 'फिर खोलें')}
                  </Button>
                ),
              ])}
            />
          </Card>
        )}
      </Resource>
    </>
  )
}

import { useState } from 'react'
import { useT } from './context'
import { http } from './http'
import { Card, Input, Select, Button, Toast, Resource, useAction, formData, Table } from './ui'
export default function Catalog() {
  const t = useT(),
    [id, select] = useState(''),
    { feedback, result, run, busy } = useAction()
  return (
    <Resource load={() => http.get('/catalog')}>
      {({ facilities, procedures }) => {
        const f = facilities.find((item) => item.facilityId === id) || facilities[0]
        if (!f) return <Card>{t('none')}</Card>
        return (
          <>
            <Card className="stack">
              <h2>{t('Facility catalog', 'अस्पताल सूची')}</h2>
              <Select
                label={t('Hospital', 'अस्पताल')}
                value={f.facilityId}
                options={facilities.map((i) => ({ label: i.name, value: i.facilityId }))}
                onChange={(e) => select(e.target.value)}
              />
              <form
                className="stack"
                key={f.facilityId}
                onSubmit={(e) => {
                  e.preventDefault()
                  const data = formData(e)
                  run(() =>
                    http.patch('/catalog/' + f.facilityId, {
                      ...data,
                      emergency: !!data.emergency,
                      ayushmanEmpanelled: !!data.ayushmanEmpanelled,
                    }),
                  )
                }}
              >
                <div className="two">
                  <Input name="name" label={t('Name', 'नाम')} required defaultValue={f.name} />
                  <Input name="area" label={t('Area', 'क्षेत्र')} required defaultValue={f.area} />
                  <Input
                    type="number"
                    step="any"
                    name="lat"
                    label={t('Latitude', 'अक्षांश')}
                    required
                    defaultValue={f.lat}
                  />
                  <Input
                    type="number"
                    step="any"
                    name="lng"
                    label={t('Longitude', 'देशांतर')}
                    required
                    defaultValue={f.lng}
                  />
                </div>
                <label>
                  <input name="emergency" type="checkbox" defaultChecked={f.emergency} />{' '}
                  {t('Emergency services', 'आपात सेवाएँ')}
                </label>
                <label>
                  <input
                    name="ayushmanEmpanelled"
                    type="checkbox"
                    defaultChecked={f.ayushmanEmpanelled}
                  />{' '}
                  {t('Ayushman empanelled', 'आयुष्मान सूची में')}
                </label>
                <Button type="submit" disabled={busy}>
                  {t('save')}
                </Button>
                {feedback}
                {result?.facilityId === f.facilityId && (
                  <Toast>{t('Facility updated', 'अस्पताल अपडेट हुआ')}</Toast>
                )}
              </form>
            </Card>
            <Card>
              <Table
                headers={[t('procedure'), t('Specialty', 'विशेषता')]}
                rows={procedures.map((p) => [p.name, p.specialty])}
              />
            </Card>
          </>
        )
      }}
    </Resource>
  )
}

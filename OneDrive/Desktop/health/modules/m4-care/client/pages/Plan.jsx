import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useT } from '@base/context'
import {
  Card,
  Button,
  Input,
  PageHeader,
  Badge,
  Stepper,
  Alert,
  Resource,
  useAction,
  money,
  formData,
} from '@base/ui'
import { useApi } from '../api'
export default function Plan() {
  const t = useT(),
    api = useApi(),
    { planId: id } = useParams(),
    [plan, set] = useState(null),
    { run, feedback, busy } = useAction()
  return (
    <>
      <PageHeader title={t('carePlan')} />
      <Resource load={() => api.plan({ id })}>
        {(initial) => {
          const p = plan || initial
          return (
            <Card className="stack">
              <h2>
                {p.name} · {p.facility}
              </h2>
              <div className="two">
                <Alert>
                  {t('Indicative estimate', 'सांकेतिक अनुमान')} · {money(p.estimate)}
                </Alert>
                <Alert>
                  {t('Spent', 'खर्च हुआ')} · {money(p.actual)}
                </Alert>
              </div>
              <Stepper
                steps={p.steps.map((s) => (
                  <form
                    key={s.id}
                    className="row flex-1 justify-between items-end"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const spent = Number(formData(e).spent)
                      run(
                        () => api.step({ id, stepId: s.id, status: 'Completed', spent }),
                        (updated) => {
                          if (!api.mock) return set(updated)
                          const steps = p.steps.map((x) =>
                            x.id === s.id ? { ...x, spent, status: 'Completed' } : x,
                          )
                          set({
                            ...p,
                            steps,
                            actual: steps.reduce((n, x) => n + (x.spent || 0), 0),
                          })
                        },
                      )
                    }}
                  >
                    <div>
                      {s.title} <Badge>{s.status}</Badge>
                    </div>
                    <Input
                      label={t('Expense (₹)', 'खर्च (₹)')}
                      type="number"
                      step="0.01"
                      name="spent"
                      min="0"
                      required
                      defaultValue={s.spent || 0}
                    />
                    <Button type="submit" disabled={busy} variant="secondary">
                      {s.status === 'Completed' ? t('save') : t('Mark done', 'पूरा करें')}
                    </Button>
                  </form>
                ))}
              />
              {feedback}
              <div className="row">
                <Button to="/care/reminders">{t('careReminders')}</Button>
                {p.bookingId && (
                  <Button variant="secondary" to={'/care/booking/' + p.bookingId}>
                    {t('careBooking')}
                  </Button>
                )}
              </div>
            </Card>
          )
        }}
      </Resource>
    </>
  )
}

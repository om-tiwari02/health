import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useT } from '@base/context'
import {
  Card,
  Button,
  PageHeader,
  Badge,
  Stepper,
  Alert,
  Resource,
  useAction,
  money,
} from '@base/ui'
import { useApi } from '../api'
// TODO(M4): Update real steps and spending.
export default function Plan() {
  const t = useT(),
    api = useApi(),
    { planId: id } = useParams(),
    [completed, set] = useState([]),
    { run, feedback } = useAction()
  return (
    <>
      <PageHeader title={t('carePlan')} />
      <Resource load={() => api.plan({ id })}>
        {(p) => (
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
                <div className="row flex-1 justify-between" key={s.id}>
                  {s.title}
                  {s.status === 'Completed' || completed.includes(s.id) ? (
                    <Badge>{t('Completed', 'पूरा')}</Badge>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() =>
                        run(
                          () => api.step({ id, stepId: s.id, status: 'Completed' }),
                          () => set([...completed, s.id]),
                        )
                      }
                    >
                      {t('Pending · Mark done', 'बाकी · पूरा करें')}
                    </Button>
                  )}
                </div>
              ))}
            />
            {feedback}
            <Button to="/care/reminders">{t('careReminders')}</Button>
          </Card>
        )}
      </Resource>
    </>
  )
}

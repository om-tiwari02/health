import { lineChecks } from '../../schedules'
import { billTotal, duplicates } from '../../../../base/shared/bill'
import { useState, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useT } from '@base/context'
import {
  Card,
  Button,
  PageHeader,
  Input,
  Select,
  Resource,
  formData,
  useAction,
  money,
  EmptyState,
} from '@base/ui'
import DocumentText from '@base/ui/DocumentText'
import { useApi } from '../api'
export default function Audit() {
  const t = useT(),
    api = useApi(),
    go = useNavigate(),
    [params] = useSearchParams(),
    { run, feedback, busy } = useAction(),
    [amount, set] = useState(''),
    [lines, checkLines] = useState([]),
    [matches, flag] = useState([])
  const refId = params.get('ref') || ''
  const { options } = api
  const load = useCallback(
    () => options({ bookingId: refId.startsWith('B') ? refId : '' }),
    [refId, options],
  )
  return (
    <>
      <PageHeader title={t('costAudit')} />
      <Resource load={load}>
        {({ estimates, booking, bookings, procedures, hospitalBill }) => {
          const choices = [
            ...(estimates || [{ estimateId: 'E101', high: 19000, procedureId: 'P1' }]).map((e) => ({
              value: e.estimateId,
              label:
                t('Estimate', 'अनुमान') +
                ' · ' +
                procedures.find((p) => p.procedureId === e.procedureId)?.name +
                ' · ' +
                money(e.high) +
                ' · ' +
                e.estimateId.slice(-6),
            })),
            ...(bookings || [booking]).map((b) => ({
              value: b.bookingId,
              label:
                t('Booking', 'बुकिंग') + ' · ' + money(b.lockedPrice) + ' · ' + b.bookingId.slice(-6),
            })),
          ]
          return choices.length ? (
            <Card>
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault()
                  const { ref, billAmount, bill } = formData(e)
                  run(
                    () =>
                      api.audit({
                        billAmount,
                        duplicateCount: duplicates(bill).length,
                        [ref.startsWith('E') ? 'estimateId' : 'bookingId']: ref,
                      }),
                    (a) => go('/cost/audit/' + a.auditId + '?ref=' + ref),
                  )
                }}
              >
                <Select
                  label={t('Compare against', 'तुलना करें')}
                  name="ref"
                  options={choices}
                  defaultValue={params.get('ref') || choices[0].value}
                />
                {hospitalBill > 0 && (
                  <Button variant="secondary" onClick={() => set(hospitalBill)}>
                    {t('Use hospital-reported bill', 'अस्पताल की राशि लें')} · {money(hospitalBill)}
                  </Button>
                )}
                <DocumentText
                  name="bill"
                  label={t('Optional bill scan', 'बिल स्कैन (वैकल्पिक)')}
                  onText={(text) => {
                    set(billTotal(text))
                    flag(duplicates(text))
                    checkLines(lineChecks(text))
                  }}
                />
                <Input
                  label={t('Confirm final amount (₹)', 'अंतिम राशि जाँचें (₹)')}
                  name="billAmount"
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => set(e.target.value)}
                />
                <p className="text-sm">
                  {t(
                    'Local unit check • enter one CGHS code and unit price per line, e.g. RI089 2500 (synthetic sample). Unmatched lines are skipped.',
                    'हर पंक्ति में CGHS कोड और इकाई मूल्य लिखें। उदाहरण RI089 2500 (synthetic sample)। अज्ञात पंक्तियाँ छोड़ दी जाएँगी।',
                  )}
                </p>
                {lines.map((x) => (
                  <p key={x.row}>
                    <a className="underline" href={x.url} target="_blank" rel="noreferrer">
                      CGHS 2025 • Tier II • {x.code}
                    </a>{' '}
                    · {money(x.price)} / {money(x.high)} {t('NABH benchmark', 'NABH संदर्भ')} ·{' '}
                    {x.excess
                      ? t('Check difference ', 'अंतर जाँचें ') + money(x.excess)
                      : t('Within benchmark', 'संदर्भ सीमा में')}
                  </p>
                ))}
                {matches.map(([x, y]) => (
                  <p key={y}>
                    {t('Check identical bill lines', 'एक जैसी पंक्तियाँ जाँचें')} {x} · {y}
                  </p>
                ))}
                <p>
                  {t(
                    'Saving stores the total, reference and count of repeated lines. The scan stays on your device.',
                    'केवल राशि, संदर्भ और दोहराई गई पंक्तियों की संख्या सहेजी जाएगी।',
                  )}
                </p>
                {feedback}
                <Button type="submit" disabled={busy}>
                  {t('Check bill', 'बिल जाँचें')}
                </Button>
              </form>
            </Card>
          ) : (
            <EmptyState>
              <p>{t('Create an estimate or booking first.', 'पहले अनुमान या बुकिंग बनाएँ।')}</p>
              <Button to="/cost/estimate">{t('costEstimate')}</Button>
            </EmptyState>
          )
        }}
      </Resource>
    </>
  )
}

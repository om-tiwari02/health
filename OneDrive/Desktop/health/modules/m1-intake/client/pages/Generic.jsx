import { useT } from '@base/context'
import { Card, Button, PageHeader, Input, Table, formData, useAction, money } from '@base/ui'
import { useApi } from '../api'
export default function Generic() {
  const t = useT(),
    api = useApi(),
    { run, result, feedback } = useAction()
  return (
    <>
      <PageHeader
        title={t('intakeGeneric')}
        description={t(
          'Indicative estimate • historical PMBI comparisons per pack, not current quotes. Match ingredient, strength and form with your doctor and pharmacist before any switch.',
          'केवल उदाहरण। दवा बदलने से पहले फार्मासिस्ट से पूछें।',
        )}
      />
      <Card className="stack">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            const data = formData(e)
            run(() => api.generic(data))
          }}
        >
          <Input
            label={t('Ingredient name', 'दवा के घटक का नाम')}
            name="drug"
            required
            defaultValue={api.mock ? 'SampleCal' : 'Paracetamol'}
          />
          {!api.mock && (
            <p className="text-sm">
              Indicative estimate ·{' '}
              {t(
                'Historical prices per 10 tablets. Search paracetamol, calcium, montelukast or amlodipine. Check the full combination with a pharmacist.',
                '10 गोलियों की पुरानी कीमतें। दवा बदलने से पहले डॉक्टर और फार्मासिस्ट से पुष्टि करें।',
              )}
            </p>
          )}
          <Button type="submit">{t('Compare published prices', 'नमूना कीमतें देखें')}</Button>
        </form>
        {feedback}
        {result?.length === 0 && (
          <p>
            {t(
              'No match in this four-pack index. Try an ingredient name.',
              'दवा के घटक का नाम खोजें।',
            )}
          </p>
        )}
        {result?.length > 0 && (
          <Table
            headers={[
              t('Source', 'स्रोत'),
              t('Generic', 'जेनेरिक'),
              t('Comparator', 'तुलना'),
              'Jan Aushadhi',
              t('Difference', 'अंतर'),
            ]}
            rows={result.map((d) => [
              d.url ? (
                <a key={d.generic} className="underline" href={d.url}>
                  {d.brand}
                </a>
              ) : (
                d.brand
              ),
              d.generic,
              money(d.price),
              money(d.jan),
              money(d.price - d.jan),
            ])}
          />
        )}
      </Card>
    </>
  )
}

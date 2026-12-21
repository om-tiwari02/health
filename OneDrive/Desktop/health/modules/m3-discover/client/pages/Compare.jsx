import { useSearchParams, Link } from 'react-router-dom'
import { useT } from '@base/context'
import { Button, Card, PageHeader, Table, DisclaimerBanner, Resource, money } from '@base/ui'
import { useApi } from '../api'
export default function Compare() {
  const t = useT(),
    api = useApi(),
    [params] = useSearchParams()
  if (!params.get('ids'))
    return (
      <>
        <PageHeader title={t('discoverCompare')} />
        <Card className="stack">
          <p>
            {t(
              'Choose 2–4 facilities in the same directory to compare.',
              'तुलना के लिए एक ही सूची से 2–4 अस्पताल चुनें।',
            )}
          </p>
          <Button to="/discover">{t('Find hospitals', 'अस्पताल खोजें')}</Button>
        </Card>
      </>
    )
  const facilityIds = params.get('ids').split(',').slice(0, 4)
  return (
    <>
      <PageHeader title={t('discoverCompare')} />
      {params.get('mode') === 'directory' ? (
        <p>
          {t(
            'Confirm rates and appointment availability directly.',
            'कीमत और उपलब्धता की पुष्टि अस्पताल से करें।',
          )}
        </p>
      ) : (
        <DisclaimerBanner estimate />
      )}
      <Resource load={() => api.compare({ ...Object.fromEntries(params), facilityIds })}>
        {(list) => (
          <Card>
            <Table
              headers={[
                t('Facility', 'अस्पताल'),
                ...list.map((f) => (
                  <Link
                    className="text-brand"
                    key={f.facilityId}
                    to={'/discover/facility/' + f.facilityId + '?' + params}
                  >
                    {f.name}
                  </Link>
                )),
              ]}
              rows={[
                [
                  t('Cost', 'खर्च'),
                  ...list.map((f) => (f.low == null ? '—' : money(f.low) + ' – ' + money(f.high))),
                ],
                ...(list.some((f) => f.rateCard)
                  ? [
                      [
                        t('Hospital rate card', 'अस्पताल दर सूची'),
                        ...list.map((f) =>
                          f.rateCard
                            ? money(f.rateCard.price) + ' · ' + f.rateCard.posted.slice(0, 10)
                            : '—',
                        ),
                      ],
                    ]
                  : []),
                [
                  t('Rating', 'रेटिंग'),
                  ...list.map((f) =>
                    f.rating
                      ? '★ ' + f.rating + (f.reviewCount ? ' (' + f.reviewCount + ')' : '')
                      : '—',
                  ),
                ],
                [t('Distance', 'दूरी'), ...list.map((f) => f.km + ' km')],
                [
                  params.get('mode') === 'directory'
                    ? t('Category', 'श्रेणी')
                    : t('Services', 'सेवाएँ'),
                  ...list.map((f) => (f.directory ? f.category : f.services.join(', '))),
                ],
                [t('Specialties', 'विशेषताएँ'), ...list.map((f) => f.specialties.join(', '))],
                [
                  t('Open slots', 'खाली स्लॉट'),
                  ...list.map((f) =>
                    f.open == null ? '—' : f.open ? t('Yes', 'हाँ') : t('No', 'नहीं'),
                  ),
                ],
              ]}
            />
          </Card>
        )}
      </Resource>
    </>
  )
}

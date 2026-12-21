import { money } from '@base/ui'
import { useT } from '@base/context'
export default function DirectoryLinks({ facility: f }) {
  const t = useT()
  const destination = encodeURIComponent(f.name + ', ' + f.area + ', Bhopal, India')
  const links = [
    [f.source, t('Department source', 'विभाग का स्रोत')],
    [f.mapSource, t('Map source', 'स्थान का स्रोत')],
    ...(f.website ? [[f.website, t('Hospital website', 'अस्पताल की वेबसाइट')]] : []),
    [
      'https://www.google.com/maps/dir/?api=1&destination=' + destination + '&travelmode=driving',
      t('Road distance & travel time ↗', 'सड़क दूरी और समय ↗'),
    ],
    [
      'https://www.google.com/maps/search/?api=1&query=' + destination,
      t('Check reviews on Maps ↗', 'Maps पर समीक्षाएँ देखें ↗'),
    ],
  ]
  return (
    <>
      {f.verified && (
        <div>
          <strong>{t('Partner hospital', 'भागीदार अस्पताल')}</strong>
          {f.rateCard && (
            <p>
              {t('Indicative estimate • hospital rate card', 'सांकेतिक अनुमान • अस्पताल दर सूची')} ·{' '}
              {money(f.rateCard.price)} · {f.rateCard.posted.slice(0, 10)}
            </p>
          )}
          <p>
            {f.open
              ? t('Indicative estimate • hospital offers', 'सांकेतिक अनुमान • अस्पताल के ऑफ़र') +
                ' · ' +
                money(f.low) +
                ' – ' +
                money(f.high)
              : t('No matching slots posted', 'कोई उपयुक्त स्लॉट नहीं')}
          </p>
          <p>
            {f.rating
              ? '★ ' +
                f.rating +
                '/5 · ' +
                f.reviewCount +
                ' ' +
                t('patients after completed visits', 'इलाज पूरा करने वाले मरीज़')
              : t(
                  'Ratings appear after 3 patients confirm their visits and rate care.',
                  'तीन मरीज़ों से पुष्टि और रेटिंग मिलने पर औसत दिखेगा।',
                )}
          </p>
        </div>
      )}
      <div className="row text-sm">
        {links.map(([url, label]) => (
          <a
            key={url}
            href={url}
            className="underline text-teal-800"
            target="_blank"
            rel="noopener noreferrer"
          >
            {label}
          </a>
        ))}
      </div>
    </>
  )
}

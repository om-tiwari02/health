import { useState } from 'react'
import { useT } from '../context'
import { Button } from './index'
export default function Location({ onChange }) {
  const t = useT(),
    [status, set] = useState('default')
  return (
    <div className="row">
      <Button
        variant="secondary"
        onClick={() => {
          const error = () => set('failed')
          if (!navigator.geolocation) return error()
          set('loading')
          navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
              onChange({ lat: +coords.latitude.toFixed(3), lng: +coords.longitude.toFixed(3) })
              set('active')
            },
            error,
            { timeout: 8000 },
          )
        }}
      >
        {t('Use my location', 'मेरी लोकेशन लें')}
      </Button>
      <p>
        {status === 'active'
          ? t('Using approximate location', 'अनुमानित स्थान')
          : status === 'loading'
            ? t('loading')
            : status === 'failed'
              ? t('Location unavailable. Using Bhopal.', 'भोपाल का स्थान उपयोग हुआ।')
              : t(
                  'Distances from Bhopal centre. Optional location is shared with the app server.',
                  'दूरी भोपाल केंद्र से है। वैकल्पिक स्थान ऐप सर्वर से साझा होगा।',
                )}
      </p>
    </div>
  )
}

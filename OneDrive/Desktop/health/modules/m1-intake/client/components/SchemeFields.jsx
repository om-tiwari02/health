import { useT } from '@base/context'
import { Input, Select } from '@base/ui'
export default function SchemeFields({ values: v, set, procedureId }) {
  const t = useT()
  const select = (name, label, options) => (
    <Select
      label={label}
      name={name}
      value={v[name] || ''}
      onChange={(e) => set({ ...v, [name]: e.target.value })}
      options={[['', t('Not sure', 'पता नहीं')], ...options].map(([value, label]) => ({
        value,
        label,
      }))}
    />
  )
  const toggle = (name, label) => (
    <label>
      <input
        type="checkbox"
        name={name}
        value="yes"
        checked={v[name] === 'yes'}
        onChange={(e) => set({ ...v, [name]: e.target.checked ? 'yes' : '' })}
      />{' '}
      {label}
    </label>
  )
  return (
    <div className="stack">
      <div className="two">
        <Input
          type="number"
          min="0"
          max="125"
          step="1"
          name="age"
          value={v.age ?? ''}
          onChange={(e) => set({ ...v, age: e.target.value })}
          label={t('Age in Aadhaar (optional)', 'आधार के अनुसार उम्र (वैकल्पिक)')}
        />
        {select('setting', t('Type of care', 'इलाज का प्रकार'), [
          ['opd', t('Outpatient visit or separate test', 'ओपीडी या अलग जाँच')],
          ['admission', t('Hospital admission or day-care package', 'भर्ती या डे-केयर पैकेज')],
        ])}
      </div>
      {toggle('card', t('I have an Ayushman card', 'मेरे पास आयुष्मान कार्ड है'))}
      {toggle('mp', t('I live in Madhya Pradesh', 'मैं मध्य प्रदेश का निवासी हूँ'))}
      {v.mp === 'yes' &&
        select(
          'category',
          t('MP family eligibility record', 'मध्य प्रदेश में परिवार का पात्रता रिकॉर्ड'),
          [
            ['food', t('Food security eligibility slip', 'खाद्य सुरक्षा पात्रता पर्ची')],
            ['sambal', t('Sambal beneficiary family', 'संबल लाभार्थी परिवार')],
          ],
        )}
      {procedureId === 'P7' && (
        <div className="two">
          {select('delivery', t('Planned delivery facility', 'प्रसव का स्थान'), [
            ['public', t('Government health institution', 'सरकारी स्वास्थ्य संस्थान')],
            ['private', t('Private hospital', 'निजी अस्पताल')],
          ])}
          {v.mp === 'yes' &&
            select('area', t('Mother’s area of residence', 'माँ का निवास क्षेत्र'), [
              ['urban', t('Urban', 'शहरी')],
              ['rural', t('Rural', 'ग्रामीण')],
            ])}
        </div>
      )}
      {toggle('assistance', t('I need financial assistance', 'मुझे वित्तीय सहायता चाहिए'))}
    </div>
  )
}

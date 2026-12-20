export default {
  id: 'care',
  name: { en: 'Care Plan, Slots & Admin', hi: 'देखभाल, स्लॉट और प्रबंधन' },
  description: {
    en: 'Manage your care plan, bookings and reminders.',
    hi: 'देखभाल, बुकिंग और अनुस्मारक संभालें।',
  },
  icon: 'ClipboardList',
  apiPrefix: '/api/care',
  routePrefix: '/care',
  roles: ['patient', 'hospital_admin'],
  nav: [
    {
      path: '/care/plans',
      roles: ['patient'],
      title: { en: 'My plans', hi: 'मेरी योजनाएँ' },
      label: { en: 'Care', hi: 'देखभाल' },
    },
    {
      path: '/care/reminders',
      roles: ['patient'],
      title: { en: 'Reminders', hi: 'अनुस्मारक' },
      label: { en: 'Reminders', hi: 'अनुस्मारक' },
    },
    {
      path: '/care/profile',
      roles: ['patient'],
      title: { en: 'Health profile', hi: 'स्वास्थ्य प्रोफ़ाइल' },
      label: { en: 'Health profile', hi: 'स्वास्थ्य प्रोफ़ाइल' },
    },
    {
      path: '/care/admin/slots',
      roles: ['hospital_admin'],
      title: { en: 'Slots', hi: 'स्लॉट' },
      label: { en: 'Care', hi: 'देखभाल' },
    },
    {
      path: '/care/admin/rates',
      roles: ['hospital_admin'],
      title: { en: 'Rate card', hi: 'दर सूची' },
      label: { en: 'Rate card', hi: 'दर सूची' },
    },
    {
      path: '/care/admin/bookings',
      roles: ['hospital_admin'],
      title: { en: 'Bookings', hi: 'बुकिंग' },
      label: { en: 'Bookings', hi: 'बुकिंग' },
    },
  ],
  owner: 'Teammate 4',
}

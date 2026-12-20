export default {
  id: 'discover',
  name: { en: 'Discovery & Comparison', hi: 'अस्पताल खोज और तुलना' },
  description: {
    en: 'Find nearby hospitals and compare facilities and packages.',
    hi: 'नज़दीकी अस्पताल खोजें और सुविधाओं की तुलना करें।',
  },
  icon: 'Hospital',
  apiPrefix: '/api/discover',
  routePrefix: '/discover',
  roles: ['patient'],
  nav: [
    {
      path: '/discover',
      roles: ['patient'],
      title: { en: 'Find hospitals', hi: 'अस्पताल खोजें' },
      label: { en: 'Hospitals', hi: 'अस्पताल' },
    },
    {
      path: '/discover/compare',
      roles: ['patient'],
      title: { en: 'Compare', hi: 'तुलना' },
      label: { en: 'Compare', hi: 'तुलना' },
    },
    {
      path: '/discover/recommend',
      roles: ['patient'],
      title: { en: 'Recommendations', hi: 'सुझाव' },
      label: { en: 'Recommendations', hi: 'सुझाव' },
    },
  ],
  owner: 'Teammate 3',
}

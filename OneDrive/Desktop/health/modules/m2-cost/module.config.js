export default {
  id: 'cost',
  name: { en: 'Cost Engine & Bill Audit', hi: 'खर्च और बिल जाँच' },
  description: {
    en: 'Explore treatment estimates, savings and final bill checks.',
    hi: 'इलाज का खर्च, बचत और अंतिम बिल जाँचें।',
  },
  icon: 'Calculator',
  apiPrefix: '/api/cost',
  routePrefix: '/cost',
  roles: ['patient'],
  nav: [
    {
      path: '/cost/estimate',
      roles: ['patient'],
      title: { en: 'Cost estimate', hi: 'खर्च का अनुमान' },
      label: { en: 'Costs', hi: 'खर्च' },
    },
    {
      path: '/cost/audit',
      roles: ['patient'],
      title: { en: 'Bill audit', hi: 'बिल जाँच' },
      label: { en: 'Bill audit', hi: 'बिल जाँच' },
    },
  ],
  owner: 'Teammate 2',
}

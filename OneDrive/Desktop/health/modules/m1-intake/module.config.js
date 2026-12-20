export default {
  id: 'intake',
  name: { en: 'Patient Intake & Guidance', hi: 'मरीज़ जानकारी और मार्गदर्शन' },
  description: {
    en: 'Describe your concern, check schemes and compare medicine prices.',
    hi: 'अपनी समस्या बताएँ, योजनाएँ और दवा की कीमतें देखें।',
  },
  icon: 'MessagesSquare',
  apiPrefix: '/api/intake',
  routePrefix: '/intake',
  roles: ['patient'],
  nav: [
    {
      path: '/intake/chat',
      roles: ['patient'],
      title: { en: 'Chat', hi: 'चैट' },
      label: { en: 'Guidance', hi: 'मार्गदर्शन' },
    },
    {
      path: '/intake/form',
      roles: ['patient'],
      title: { en: 'New case', hi: 'नया केस' },
      label: { en: 'New case', hi: 'नया केस' },
    },
    {
      path: '/intake/report',
      roles: ['patient'],
      title: { en: 'Report summary', hi: 'रिपोर्ट सारांश' },
      label: { en: 'Report summary', hi: 'रिपोर्ट सारांश' },
    },
    {
      path: '/intake/eligibility',
      roles: ['patient'],
      title: { en: 'Schemes', hi: 'योजनाएँ' },
      label: { en: 'Schemes', hi: 'योजनाएँ' },
    },
    {
      path: '/intake/generic',
      roles: ['patient'],
      title: { en: 'Medicine prices', hi: 'दवा की कीमतें' },
      label: { en: 'Medicine prices', hi: 'दवा की कीमतें' },
    },
    {
      path: '/intake/emergency',
      roles: ['patient'],
      title: { en: 'Emergency', hi: 'आपातकाल' },
      label: { en: 'Emergency', hi: 'आपातकाल' },
    },
  ],
  owner: 'Teammate 1',
}

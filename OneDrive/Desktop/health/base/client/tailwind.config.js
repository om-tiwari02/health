export default {
  content: [
    './index.html',
    './*.{jsx,js}',
    './ui/**/*.{js,jsx}',
    '../../modules/*/client/**/*.{js,jsx}',
  ],
  theme: { extend: { colors: { brand: '#006e64', ink: '#103a40' } } },
}

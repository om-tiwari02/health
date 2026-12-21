const book = 'https://janaushadhi.gov.in/Data/pmbjp-book.pdf#page=5'
const comparison =
  'https://janaushadhi.gov.in/pdf/Writeup%20on%209%20year%20journey_15062023.pdf#page=3'
export const medicines = [
  ['Paracetamol 500 mg', 8.72, 4.15, book, 'पैरासिटामोल'],
  ['Calcium 500 mg + Vitamin D3 500 IU', 127, 8, comparison, 'कैल्शियम विटामिन'],
  ['Montelukast sodium 10 mg', 311, 19.8, comparison, 'मोंटेलुकास्ट'],
  ['Amlodipine 5 mg + Atenolol 50 mg', 91, 7, comparison, 'एम्लोडिपिन एटेनोलोल'],
].map(([generic, price, jan, url, keywords]) => ({
  generic: generic + ' • 10 tablets',
  brand: url === book ? 'BPPI product book' : 'PMBI 2023',
  price,
  jan,
  url,
  keywords,
}))

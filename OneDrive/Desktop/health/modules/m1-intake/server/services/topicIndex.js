// Medical names and synonyms from https://medlineplus.gov/all_healthtopics.html
import topics from './healthTopics.json' with { type: 'json' }

const aliases = {
  dengue: 'डेंगू|डेंगु|dengu|dengoo',
  malaria: 'मलेरिया|maleriya',
  salmonellainfections: 'typhoid|टाइफाइड|टायफाइड|टाइफॉइड',
  tuberculosis: 'टीबी|क्षय रोग|tuberculous|tubercilosis',
  jaundice: 'पीलिया|piliya|peeliya',
  pneumonia: 'निमोनिया|numonia|pneumoniaa',
  anemia: 'एनीमिया|खून की कमी|khoon ki kami',
  asthma: 'दमा|अस्थमा|dama',
  gout: 'गाउट',
  highbloodpressure: 'हाई बीपी|उच्च रक्तचाप|bp high|high bp',
  diabetes: 'मधुमेह|डायबिटीज|डायबिटीज़|sugar ki bimari|diabities|sugar disease',
  commoncold: 'जुकाम|ज़ुकाम|सर्दी|jukam|jukaam|zukam',
  sorethroat: 'गला खराब|गले में दर्द|gala kharab|gale me dard',
  cough: 'खाँसी|खांसी|khasi|khansi|khaansi',
  fever: 'बुखार|bukhar|bukhaar|bhukhar',
  nauseaandvomiting: 'उल्टी|उलटियां|उल्टियाँ|मतली|ulti|ultiya|vomiting|vomit',
  diarrhea: 'दस्त|दस्त लगना|लूज मोशन|loose motions|loose motion|dast|diarrhoea',
  constipation: 'कब्ज|कब्ज़|kabz|kabj',
  heartburn: 'एसिडिटी|acidity|सीने में जलन',
  abdominalpain: 'पेट दर्द|पेट में दर्द|pet dard|pet me dard|pet mai dard|stomach ache|stomach pain',
  gallstones: 'पित्त की पथरी|पित्ताशय की पथरी|gall bladder stone|gallbladder stone',
  kidneystones: 'गुर्दे की पथरी|किडनी स्टोन|kidney stone',
  urinarytractinfections: 'पेशाब में जलन|peshab me jalan|peshab mein jalan',
  dialysis: 'डायलिसिस',
  backpain: 'कमर दर्द|कमर में दर्द|पीठ में दर्द|kamar dard|kamar me dard',
  arthritis: 'गठिया|gathiya',
  migraine: 'माइग्रेन|migren',
  epilepsy: 'मिर्गी|mirgi',
  eczema: 'एक्जिमा|एक्ज़िमा',
  psoriasis: 'सोरायसिस',
  vitiligo: 'सफेद दाग|सफ़ेद दाग',
  acne: 'मुंहासे|मुहाँसे|pimples',
  itching: 'खुजली|खुजली होना|khujli',
  edema: 'सूजन|sujan|soojan|swelling',
  hairloss: 'बाल झड़ना|बाल गिरना|hairfall|hair fall',
  cataract: 'मोतियाबिंद|motiyabind',
  earinfections: 'कान का इंफेक्शन',
  sinusitis: 'साइनस|साइनसाइटिस',
  fatigue: 'थकान|thakan|thakaan',
  hemorrhoids: 'पाइल्स|बवासीर|bawasir',
  hepatitis: 'हेपेटाइटिस',
  appendicitis: 'अपेंडिसाइटिस|अपेंडिक्स',
  hernia: 'हर्निया',
  cancer: 'कैंसर|केंसर',
  sicklecelldisease: 'सिकल सेल|sickle cell',
}

const normalize = (value) =>
  value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
    .trim()
const index = new Map()
const ambiguous = new Set()
const excluded = new Set(
  'help pain care cold sun water gas hand foot fats diet sleep fear age test tests aid aids add act bed can lab health medicine drugs medicines illness disease treatment infection problems injuries blood body surgery symptoms'.split(
    ' ',
  ),
)
for (const [id, names] of Object.entries(topics)) {
  for (const label of [...names, ...(aliases[id]?.split('|') || [])]) {
    const word = normalize(label)
    if (word.length < 3 || excluded.has(word) || word.split(' ').length > 9) continue
    if (index.has(word) && index.get(word) !== id) ambiguous.add(word)
    else index.set(word, id)
  }
}
for (const word of ambiguous) index.delete(word)

// A spelling suggestion is never treated as a confirmed medical topic.
const spellings = [...index.keys()].filter((w) => /^[a-z]{7,30}$/.test(w))
function oneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  if (b.length > a.length) return oneEdit(b, a)
  let i = 0
  while (i < b.length && a[i] === b[i]) i++
  return a.length === b.length
    ? a.slice(i + 1) === b.slice(i + 1) ||
        (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
    : a.slice(i + 1) === b.slice(i)
}
export function matchTopic(text) {
  const words = normalize(text.replace(/\S+@\S+|https?:\/\/\S+/gi, ' ')).split(' ')
  for (let n = Math.min(words.length, 9); n > 0; n--) {
    for (let i = 0; i + n <= words.length; i++) {
      const id = index.get(words.slice(i, i + n).join(' '))
      if (id) return { id, name: topics[id][0] }
    }
  }
  for (const word of words.filter((w) => /^[a-z]{7,30}$/.test(w)).slice(0, 12)) {
    const suggestions = new Set(
      spellings.filter((w) => w[0] === word[0] && oneEdit(word, w)).map((w) => index.get(w)),
    )
    if (suggestions.size === 1) {
      const [id] = suggestions
      return { id, name: topics[id][0], suggested: true }
    }
  }
  return null
}

export const prompts = {
  injury: 'Unspecified physical injury',
  procedure: 'Treatment or surgery question',
  medicine: 'Medication question',
  symptom: 'Pain or other symptom',
  unclear: 'Unspecified health concern',
}
const signals = [
  [/कान|ka+an|\bears?\b/i, 'Ear'],
  [/नाक|na+ak|\bnose\b/i, 'Nose'],
  [/मुंह|मुँह|masood|मुह|जबड़|jaw|mouth|gums/i, 'Mouth or jaw'],
  [/पेट|abdomen|stomach|\bpet\b/i, 'Abdomen'],
  [/गर्दन|gardan|neck/i, 'Neck'],
  [/घुटन|ghutn|knee/i, 'Knee'],
  [/एड़ी|talwa|ankle|feet|foot|heel|पैर/i, 'Foot or ankle'],
  [/हाथ|कलाई|ha+th|kalai|\b(hand|arm|wrist)\b/i, 'Hand or arm'],
  [/आँख|आंख|aankh|\beyes?\b/i, 'Eye'],
  [/गला|गले|gala|throat/i, 'Throat'],
  [/त्वचा|चमड़ी|skin/i, 'Skin'],
  [/सिर|head|\b(?:sar|sir)\b/i, 'Head'],
  [/गाँठ|गांठ|g[ae]?anth|lump/i, 'Lump'],
  [/जलन|jalan|burning/i, 'Burning sensation'],
  [/फूल|सूजन|soojan|sujan|swelling/i, 'Swelling'],
  [/झनझन|tingling|jhanjhan/i, 'Tingling'],
  [/खिंचाव|sprain|strain|मोच|moch/i, 'Sprain or strain'],
  [/खर्च|कितना|कीमत|kharch|kimat|price|cost/i, 'Cost question'],
]
export function clarificationId(text) {
  return [
    questionType(text),
    ...signals.flatMap(([re], i) => (re.test(text) ? [i] : [])).slice(0, 2),
  ].join(':')
}
export function genericQuestion(id) {
  if (typeof id !== 'string') return null
  const [intent, ...parts] = id.split(':')
  if (
    !Object.hasOwn(prompts, intent) ||
    parts.length > 2 ||
    parts.some((n) => !/^\d+$/.test(n) || !signals[n])
  )
    return null
  return [prompts[intent], ...parts.map((i) => signals[i][1])].join(' • ')
}
export function questionType(text) {
  if (/injur|accident|chot|gira|gir gay|मोच|चोट|गिर ग|टूट|दुर्घटना/i.test(text)) return 'injury'
  if (/operat|surgery|treatment|procedure|उपचार|सर्जरी|इलाज|ilaj|ilaaj/i.test(text))
    return 'procedure'
  if (/tablet|medicine|medication|dava|dawa|दवा|गोली/i.test(text)) return 'medicine'
  if (/pain|ache|symptom|hurt|dard|bimari|दर्द|तकलीफ|बीमारी|लक्षण|परेशानी/i.test(text))
    return 'symptom'
  return 'unclear'
}

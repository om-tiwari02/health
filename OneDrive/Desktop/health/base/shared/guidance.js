import { specialtyFor } from './safety.js'
export const specialties = {
  'General medicine': 'सामान्य चिकित्सा',
  Ophthalmology: 'नेत्र रोग',
  Dentistry: 'दंत चिकित्सा',
  Orthopaedics: 'हड्डी और जोड़',
  Obstetrics: 'प्रसूति',
  Dermatology: 'त्वचा रोग',
  ENT: 'कान नाक गला',
  Physiotherapy: 'फिजियोथेरेपी',
  Cardiology: 'हृदय रोग',
  Neurology: 'तंत्रिका रोग',
  Paediatrics: 'बाल रोग',
}
export function specialtyReply(text, language, selected) {
  const department = Object.hasOwn(specialties, selected) ? selected : specialtyFor(text).en
  return language === 'hi'
    ? 'इस विभाग के बारे में डॉक्टर से पूछें • ' + specialties[department]
    : 'Ask a doctor whether to start with ' + department + '.'
}
export function reportLines(text) {
  return text
    .split(/\n|[.!?] +/)
    .map((x) => x.trim())
    .filter(Boolean)
}
export function reportReply(text, language, selection, recognized = false) {
  const hi = language === 'hi',
    lines = reportLines(text)
  const flagged = lines.filter((x) =>
    /\b(high|low|abnormal|flagged)\b|↑|↓|अधिक|असामान्य|कम है/i.test(x),
  )
  const selected = Array.isArray(selection)
    ? selection
        .filter(Number.isInteger)
        .map((i) => lines[i - 1])
        .filter(Boolean)
    : []
  const results = Array.isArray(selection)
    ? [...new Set(selected)].slice(0, 6)
    : [...new Set([...flagged, ...lines.filter((x) => /\d/.test(x)), ...lines])].slice(0, 6)
  const glossary = labDefinitions(text, language)

  if (
    !selection &&
    !recognized &&
    !glossary.length &&
    !flagged.length &&
    !/\d\s*(?:mg|g\/|mmol|%|iu|mmhg)|findings|impression|conclusion|निष्कर्ष/i.test(text)
  )
    return hi
      ? 'जाँच का नाम, नतीजा, इकाई और रिपोर्ट की संदर्भ सीमा डालें। स्कैन के लिए निष्कर्ष वाला भाग डालें।'
      : 'I could not identify a result. Paste the test name, value, units and printed reference range, or the findings section of a scan.'
  const header = hi ? 'रिपोर्ट से चुने गए नतीजे' : 'Selected report results'
  const marked = results.filter((line) => flagged.includes(line)).length
  const note = marked
    ? hi
      ? 'चिह्नित पंक्तियाँ • ' + marked + '। डॉक्टर से पूछें कि क्या इनकी दोबारा जाँच चाहिए।'
      : 'Flagged lines shown • ' + marked + '. Ask your doctor whether these need follow-up.'
    : hi
      ? 'चिह्न न दिखने से नतीजे सामान्य होने की पुष्टि नहीं होती। डॉक्टर से इकाइयाँ और संदर्भ सीमा जाँचें।'
      : 'No explicit flag found in these lines. Confirm units and reference ranges with a doctor before interpreting them.'
  return [
    header,
    ...results.map((x) => (flagged.includes(x) ? '⚑ ' : '• ') + x),
    '',
    ...glossary,
    '',
    note,
  ].join('\n')
}
export function labDefinitions(text, language) {
  const hi = language === 'hi'
  return [
    [
      /\b(?:hba1c|a1c)\b|ग्लाइकेटेड हीमोग्लोबिन/i,
      'HbA1c reflects average blood sugar over about three months.',
      'HbA1c करीब तीन महीनों की औसत ब्लड शुगर दर्शाता है।',
    ],
    [
      /glucose|blood sugar|ग्लूकोज़?|ब्लड शुगर/i,
      'A glucose result measures blood sugar. Check whether the sample was taken fasting.',
      'ग्लूकोज़ जाँच खून में शुगर मापती है। देखें कि नमूना खाली पेट लिया गया था या नहीं।',
    ],
    [
      /\btsh\b|टीएसएच/i,
      'TSH is a hormone that signals the thyroid to make thyroid hormones.',
      'TSH थायरॉइड ग्रंथि को हार्मोन बनाने का संकेत देता है।',
    ],
    [
      /ha?emoglobin|\bhgb?\b|\bhb\b|हीमोग्लोबिन/i,
      'Hemoglobin is the protein that carries oxygen in red blood cells.',
      'हीमोग्लोबिन लाल रक्त कोशिकाओं में ऑक्सीजन ले जाने वाला प्रोटीन है।',
    ],
    [
      /\brbc\b|red blood cell|लाल रक्त/i,
      'Red blood cells deliver oxygen around the body.',
      'लाल रक्त कोशिकाएँ शरीर में ऑक्सीजन पहुँचाती हैं।',
    ],
    [
      /\bwbc\b|white blood cell|श्वेत रक्त/i,
      'White blood cells help fight infections.',
      'सफेद रक्त कोशिकाएँ संक्रमण से लड़ने में मदद करती हैं।',
    ],
    [/platelet|\bplt\b|प्लेटलेट/i, 'Platelets help form clots.', 'प्लेटलेट्स खून का थक्का बनने में मदद करते हैं।'],
  ]
    .filter(([pattern]) => pattern.test(text))
    .map((entry) => entry[hi ? 2 : 1])
}

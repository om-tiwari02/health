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
export function reportReply(text, language, selection) {
  const hi = language === 'hi',
    lines = reportLines(text)
  const flagged = lines.filter((x) => /\b(high|low|abnormal|flagged)\b|↑|↓/i.test(x))
  const selected = Array.isArray(selection)
    ? selection
        .filter(Number.isInteger)
        .map((i) => lines[i - 1])
        .filter(Boolean)
    : []
  const results = Array.isArray(selection)
    ? [...new Set(selected)].slice(0, 6)
    : [...new Set([...flagged, ...lines.filter((x) => /\d/.test(x)), ...lines])].slice(0, 6)
  const glossary = [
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
  const header = hi ? 'रिपोर्ट से चुनी गई पंक्तियाँ' : 'Selected lines from your report'
  const note = hi
    ? 'High और Low का अर्थ रिपोर्ट की सीमा से ऊपर या नीचे है। इकाइयाँ और सीमा डॉक्टर से जाँचें।'
    : 'High and low refer to the range printed by the lab. Check the units and range with a doctor. Other lines may also matter.'
  return [header, ...results.map((x) => '• ' + x), ...glossary, note].join('\n')
}

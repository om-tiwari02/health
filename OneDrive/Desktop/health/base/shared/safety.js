import { injuryRisk, boneConcern } from './injury.js'
// Conservative navigation screen. Never use the absence of a match as medical clearance.
const emergencyPatterns = [
  /(?:sudden|worst ever|thunderclap).{0,18}(?:headache|head pain)|headache.{0,24}(?:sudden|cannot walk|cant walk|loss of vision)|(?:achanak|achaanak).{0,20}(?:sar|sir).{0,15}dard|अचानक.{0,18}सिर.{0,12}दर्द|sudden(?:ly)?.{0,12}confus|अचानक.{0,10}भ्रम|bol nahi pa|chal nahi pa|बोल नहीं पा|चल नहीं पा/u,
  /severe chest discomfort|chest (pain|pressure|tight|hurt|heav)|pain (in |across )?(my |the )?chest|heart attack|सीने? (में )?(तेज |तेज़ |बहुत )?(दर्द|जकड़न|दबाव)|छाती.{0,18}(दर्द|दबाव)|s[ei]+n[ae].{0,18}dard|chh?ati.{0,18}dard/u,
  /short(ness)? of breath|breathless|can ?(?:not|t) breathe|struggl.{0,12}breath|difficulty.{0,12}breath|trouble breathing|breathing (problem|difficulty)|choking|blue lips|सां?स.{0,22}(दिक्कत|नहीं|मुश्किल|तकलीफ|फूल|रुक)|साँस.{0,22}(दिक्कत|नहीं|मुश्किल|तकलीफ|फूल|रुक)|sa+a?ns.{0,24}(nahi|nhi|dikkat|taklif|phool|problem)/u,
  /bleeding|vomit.{0,12}blood|cough.{0,12}blood|blood loss|खून.{0,18}(बह|निकल|उल्टी|रुक)|रक्तस्राव|khoon.{0,15}(beh|bah|nikal)|severe burn|major accident|poisoning|overdose/u,
  /unconscious|not responding|unresponsive|passed out|fainted|seizure|convulsion|\bstroke\b|unable to speak|sudden severe headache|throat swelling|not breathing|can ?t catch my breath|बेहोशी|सांस बंद|गंभीर चोट|face droop|slurred speech|sudden.{0,15}(weakness|numbness|blindness|vision loss)|बेहोश|दौरा|बोलने में कठिनाई|अचानक.{0,15}(कमज़ोरी|सुन्न)|behosh|high fever|तेज(?:़)? बुखार|tej bukhar|tez bukhar|suicidal|kill myself|आत्महत्या/u,
]
export function redFlag(...values) {
  const text = values
    .filter((v) => typeof v === 'string')
    .join(' ')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['’]/gu, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
  return (
    emergencyPatterns.some((pattern) => pattern.test(text)) ||
    values.some((v) => injuryRisk(v) === 'emergency')
  )
}
export const emergencyText = {
  en: 'Go to emergency care now. Call 112 in India. Do not wait for a quote or a chat reply.',
  hi: 'अभी आपातकालीन विभाग जाएँ। भारत में 112 पर कॉल करें। खर्च या चैट के जवाब का इंतज़ार न करें।',
}
export const electiveProcedures = ['P1', 'P3', 'P8', 'P10']
export function canDiscussTiming(c) {
  return (
    c?.urgency === 'planned' &&
    electiveProcedures.includes(c.procedureId) &&
    !injuryRisk(c.problemText) &&
    !injuryRisk(c.reportSummary) &&
    !redFlag(c.problemText, c.reportSummary)
  )
}
export function specialtyFor(text) {
  if (boneConcern(text)) return { en: 'Orthopaedics', hi: 'हड्डी और जोड़' }
  const matches = [
    [/eye|vision|cataract|आँख|आंख|मोतिया|aankh/i, 'Ophthalmology', 'नेत्र रोग'],
    [
      /tooth|teeth|gum pain|dental|दाँत|दांत|दाढ|daant|\bdant\b|\brct\b|root[ -]?canal|रूट कैनाल|आरसीटी/i,
      'Dentistry',
      'दंत चिकित्सा',
    ],
    [/alz[h]?(?:ei|ai|i|e)mer|dementia|memory loss|अल्ज|डिमेंशिया/i, 'Neurology', 'तंत्रिका रोग'],
    [/knee|fracture|joint|bone pain|घुटन|हड्डी|जोड़/i, 'Orthopaedics', 'हड्डी और जोड़'],
    [/pregnan|प्रसव|गर्भ|delivery/i, 'Obstetrics', 'प्रसूति'],
    [/rash|skin|त्वचा|खुजली/i, 'Dermatology', 'त्वचा रोग'],
    [/ear pain|throat|sinus|कान|गला/i, 'ENT', 'कान नाक गला'],
    [/physio|rehab|फिजियो/i, 'Physiotherapy', 'फिजियोथेरेपी'],
  ]
  const [, en, hi] = matches.find(([r]) => r.test(text)) || [
    null,
    'General medicine',
    'सामान्य चिकित्सा',
  ]
  return { en, hi }
}

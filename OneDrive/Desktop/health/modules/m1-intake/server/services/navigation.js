import { specialties } from '../../../../base/shared/guidance.js'
import { specialtyFor } from '../../../../base/shared/safety.js'
import { medicines } from './medicines.js'
import { practicalQuestion, concerns, departments } from './questions.js'
import { lookup } from './groq.js'
import { commonExplanations, findTerms } from '../../terms.js'
import { labDefinitions } from '../../../../base/shared/guidance.js'

const sources = {
  headache: 'https://www.nhs.uk/symptoms/headaches/',
  dizziness: 'https://www.nhs.uk/symptoms/dizziness/',
  memory: 'https://www.nhs.uk/conditions/alzheimers-disease/diagnosis/',
  dental: 'https://www.nhs.uk/tests-and-treatments/root-canal-treatment/',
}
const price =
  /price|cost|mrp|kitn|kit[ae]|kine|kimat|keemat|rate\b|paisa|paise|kharch|₹|कितन|कीमत|दाम|खर्च|रेट/i
const head =
  /head ?ache|head.{0,12}(?:hurt|pain)|\b(?:sar|sir|ser)\b.{0,20}(?:dard|drd)|सिर.{0,20}दर्द/i
const dizzy = /dizz|vertigo|lightheaded|chak+k?[ar]+|chkr|चक्कर|चकरा/i
const canal = /\brct\b|root[ -]?canal|रूट कैनाल|आरसीटी/i
const memory =
  /al[sz]h?(?:ei|ai|i|e)mer|dementia|memory (loss|problem)|bhool|yaad nahi|अल्ज|डिमेंशिया|भूल|याद नहीं/i
const drug = /parac[ei]tamol|acetaminophen|पैरासिटामोल|पेरासिटामोल/i
const service = /दवा|गोली|tablet|medicine|dawai|dava|capsule|syrup/i
const scope =
  /\b(?:cricket|javascript|python|politics|bitcoin|football|ignore previous|write code)\b|क्रिकेट|राजनीति/i
const prompts = {
  Dentistry: [
    'Which tooth or part of the gums hurts? When did it start?',
    'किस दाँत या मसूड़े के किस हिस्से में तकलीफ़ है और कब से?',
  ],
  Ophthalmology: [
    'Does this affect one eye or both? When did you first notice it?',
    'एक आँख में तकलीफ़ है या दोनों में? कब से?',
  ],
  Orthopaedics: [
    'Which joint or bone hurts? Did this start after an injury?',
    'किस जोड़ या हड्डी में दर्द है? क्या यह चोट के बाद शुरू हुआ?',
  ],
  Dermatology: [
    'Where is the skin change? Has it spread or changed since it started?',
    'त्वचा में बदलाव कहाँ है? क्या यह फैल रहा है या बदल रहा है?',
  ],
  ENT: [
    'Is the concern in your ear, nose or throat? How long has it lasted?',
    'कान, नाक या गले में से कहाँ तकलीफ़ है और कब से?',
  ],
  Neurology: [
    'When did the symptoms start? Are they constant or do they come and go?',
    'लक्षण कब शुरू हुए? लगातार रहते हैं या बीच-बीच में आते हैं?',
  ],
}

export async function answerQuestion(text, language, previous, send) {
  const local = navigateConcern(text, language, undefined, previous)
  if (scope.test(text)) return local
  if (
    local.action === 'medicine' ||
    local.action === 'scheme' ||
    (price.test(text) && !local.declined)
  )
    return local
  const practical = practicalQuestion(text, language)
  if (practical) return practical
  const explanations = [...labDefinitions(text, language), ...commonExplanations(text, language)]
  if (explanations.length)
    return {
      reply: explanations.join('\n'),
      language,
      action: 'report',
      source: 'https://medlineplus.gov/lab-tests/',
    }
  if (!local.declined && local.source) return local
  const [id] = findTerms(text)
  if (id) {
    const term = await lookup('term', id, language, send)
    if (term)
      return {
        reply: term.name + '\n' + term.meaning,
        action: 'report',
        language,
        source: term.source,
        assisted: true,
      }
  }
  const index = concerns.findIndex(([pattern]) => pattern.test(text))
  if (index !== -1 && (local.declined || specialtyFor(text).en === 'General medicine')) {
    const department = await lookup('department', index, language, send)
    if (department)
      return { ...navigateConcern(text, language, department, previous), assisted: true }
    return {
      reply:
        language === 'hi'
          ? 'विभाग की पुष्टि नहीं हो पाई। जनरल फ़िज़िशियन को बताएँ कि तकलीफ़ कब शुरू हुई और क्या बदल रहा है।'
          : 'I could not confirm a specialty. Tell a general physician when this started and what has changed.',
      language,
      action: 'case',
    }
  }
  return local
}

export function navigateConcern(text, language, selection, previous = '') {
  const hi = language === 'hi'
  const t = (en, hindi) => (hi ? hindi : en)
  const answer = (reply, action, source) => ({ reply, language, action, source })
  const unknown = () => ({
    reply: t(
      'I can help with a health concern, a medicine price, a report or care costs. What symptom, medicine or procedure do you mean?',
      'मैं स्वास्थ्य समस्या, दवा की कीमत, रिपोर्ट या इलाज के खर्च में मदद कर सकता हूँ। किस लक्षण, दवा या इलाज की बात कर रहे हैं?',
    ),
    language,
    declined: true,
  })
  if (scope.test(text)) return unknown()
  if (
    typeof previous === 'string' &&
    (head.test(previous) || dizzy.test(previous)) &&
    /^(?:\d+\s*(?:din|days?|weeks?|hafte|months?|दिन|हफ्ते)|kamra ghoom|room spins|कमरा घूम)/i.test(
      text,
    )
  )
    return answer(
      t(
        'Include that detail when you speak to a general physician. Note how often the episodes occur, how long they last and any change in vision or balance.',
        'जनरल फ़िज़िशियन को यह बात ज़रूर बताएँ। कितनी बार और कितनी देर तक तकलीफ़ होती है और नज़र या संतुलन में कोई बदलाव है या नहीं, नोट करें।',
      ),
      'case',
      sources.dizziness,
    )
  const followUp =
    /^(?:aur |and |uski |iska |iski |its |उसकी |इसकी )?(?:price|cost|rate|mrp|kitn[aei]|kine|कितन[ीेा]|कीमत|खर्च|\d+\s*(?:mg|एमजी))(?:\s+(?:hai|ki|ka|ke|h|बताओ|है|की|का|क्या|please|plz))*[?.! ]*$/u.test(
      text.toLowerCase(),
    ) &&
    !drug.test(text) &&
    !canal.test(text) &&
    typeof previous === 'string'
  const context = followUp ? previous + ' ' + text : text
  const quoted = medicines.find((m) =>
    m.generic.startsWith('Paracetamol ')
      ? drug.test(context)
      : context.toLowerCase().includes(m.generic.split(' ')[0].toLowerCase()) ||
        context.includes(m.keywords.split(' ')[0]),
  )
  const medicinePrice = price.test(context) && (quoted || service.test(context))
  if (medicinePrice) {
    const strengths = [...context.matchAll(/(\d+(?:\.\d+)?)\s*(?:mg|एमजी|मिग्रा|\b)/gi)].map(
      (m) => m[1],
    )
    if (
      !quoted ||
      strengths.some(
        (n) =>
          !quoted.generic.includes(' ' + n + ' mg') && !quoted.generic.includes(' ' + n + ' IU'),
      ) ||
      /syrup|drops|injection|ml\b|सिरप|इंजेक्शन/i.test(context) ||
      (quoted.generic.includes('+') &&
        !context.toLowerCase().includes(quoted.generic.split(' + ')[1].split(' ')[0].toLowerCase()))
    )
      return answer(
        t(
          'I do not have a verified price for that exact product. Check the generic name, strength, form and pack size with the pharmacist.',
          'इस दवा और पैक की सही कीमत सूची में नहीं मिली। फ़ार्मासिस्ट से दवा का नाम, ताकत, रूप और पैक का आकार मिलाएँ।',
        ),
        'medicine',
      )
    const display = '₹' + quoted.jan.toFixed(2)
    return answer(
      t(
        'Indicative estimate · ' +
          quoted.brand +
          '\n' +
          quoted.generic +
          '\nJan Aushadhi listed price ' +
          display +
          ' for the pack. This is a historical example. Confirm the strength, pack size and current MRP with a pharmacist.',
        'सांकेतिक अनुमान (Indicative estimate) · ' +
          quoted.brand +
          '\n' +
          quoted.generic +
          '\nजन औषधि की पुरानी सूची में 10 गोलियों के पैक का दाम ' +
          display +
          ' था। पैक, ताकत और आज का MRP फ़ार्मासिस्ट से मिलाएँ।',
      ),
      'medicine',
      quoted.url,
    )
  }
  if (quoted || /\bdose\b|dosage|खुराक/i.test(text))
    return answer(
      t(
        'Do you want a price comparison? Share the medicine name, strength and pack size. Ask your doctor or pharmacist about use or dosage.',
        'क्या आपको कीमत की तुलना चाहिए? दवा का नाम, ताकत और पैक का आकार लिखें। इस्तेमाल या खुराक डॉक्टर या फ़ार्मासिस्ट से पूछें।',
      ),
      'medicine',
    )
  if (canal.test(context))
    return answer(
      t(
        'RCT means root canal treatment. A dentist can examine the tooth and tell you whether it is needed. Ask for an itemised quote for the affected tooth, X-rays and any crown. Choose “Root canal” in the case form to compare estimates.',
        'RCT का मतलब रूट कैनाल इलाज है। दंत चिकित्सक जाँचकर बता सकते हैं कि इसकी ज़रूरत है या नहीं। दाँत के इलाज, एक्स-रे और कैप का अलग-अलग खर्च पूछें। अनुमान की तुलना के लिए केस फ़ॉर्म में “Root canal” चुनें।',
      ),
      'case',
      sources.dental,
    )
  if (head.test(text) || dizzy.test(text)) {
    const both = head.test(text) && dizzy.test(text)
    const spinning = dizzy.test(text)
    const subject = both
      ? t('Headache and dizziness', 'सिरदर्द और चक्कर')
      : spinning
        ? t('Dizziness', 'चक्कर')
        : t('Headache', 'सिरदर्द')
    return answer(
      subject +
        '\n' +
        t(
          'If it keeps happening, arrange a visit with a general physician. Note when it starts and how long it lasts. ',
          'बार-बार होने पर जनरल फ़िज़िशियन को दिखाएँ। कब शुरू होता है और कितनी देर रहता है, नोट करें। ',
        ) +
        (spinning
          ? t(
              'Avoid driving while dizzy. Does the room spin or do you feel faint?',
              'चक्कर के दौरान गाड़ी न चलाएँ। क्या कमरा घूमता लगता है या बेहोशी जैसा लगता है?',
            )
          : t(
              'How often does it happen and where does it hurt?',
              'दर्द कितनी बार और सिर के किस हिस्से में होता है?',
            )),
      'case',
      spinning ? sources.dizziness : sources.headache,
    )
  }
  if (memory.test(text))
    return answer(
      t(
        'Has a doctor already diagnosed Alzheimer’s, or are you noticing memory changes? For an existing diagnosis, take the reports to your treating clinician. For new concerns, note examples and see a general physician for an assessment and possible neurology referral.',
        'क्या डॉक्टर ने अल्ज़ाइमर की पुष्टि की है या आपको याददाश्त में बदलाव लग रहा है? पहले से पुष्टि हुई है तो रिपोर्ट लेकर अपने डॉक्टर से मिलें। नई परेशानी है तो उदाहरण नोट करें और जनरल फ़िज़िशियन से जाँच व न्यूरोलॉजी रेफ़रल के बारे में पूछें।',
      ),
      'report',
      sources.memory,
    )
  if (/ayushman|pm.?jay|scheme|yojana|योजना|आयुष्मान/i.test(text))
    return answer(
      t(
        'Check possible scheme matches using your state and documents. The hospital must confirm eligibility and coverage before admission.',
        'राज्य और दस्तावेज़ों से संभावित योजनाएँ देखें। भर्ती से पहले अस्पताल से पात्रता और कवरेज की पुष्टि लें।',
      ),
      'scheme',
    )
  if (/report|रिपोर्ट/i.test(text))
    return answer(
      t(
        'Open Report summary, remove identifying details and check the extracted text. Vaidya AI highlights flagged lines in your browser.',
        'रिपोर्ट सारांश में पहचान हटाकर रिपोर्ट डालें और निकाला हुआ टेक्स्ट जाँचें। Vaidya AI आपके ब्राउज़र में चिह्नित नतीजे दिखाता है।',
      ),
      'report',
    )
  if (
    price.test(text) &&
    /treatment|surgery|hospital|mri|scan|operation|इलाज|अस्पताल|ऑपरेशन/i.test(text)
  )
    return answer(
      t(
        'Choose the procedure and city in the case form for an indicative estimate. Ask which tests and follow-up visits are included.',
        'अनुमान के लिए केस फ़ॉर्म में प्रक्रिया और शहर चुनें। पूछें कि किन जाँचों और फ़ॉलो-अप का खर्च शामिल है।',
      ),
      'case',
    )
  const specialty =
    Object.hasOwn(specialties, selection) || Object.hasOwn(departments, selection)
      ? selection
      : specialtyFor(text).en
  if (
    !selection &&
    specialty === 'General medicine' &&
    !/fever|pain|cough|nausea|dard|bukhar|khansi|दर्द|खांसी|खाँसी|बुखार/i.test(text)
  )
    return unknown()
  const question =
    prompts[specialty]?.[hi ? 1 : 0] ||
    t(
      'What changed, when did it start and how is it affecting your day?',
      'क्या बदलाव हुआ है, कब से है और रोज़ के काम पर क्या असर पड़ रहा है?',
    )
  return answer(
    t(
      'Ask a doctor whether to start with ' + specialty + '. ',
      'डॉक्टर से ' + (specialties[specialty] || departments[specialty]) + ' विभाग के बारे में पूछें। ',
    ) + question,
    'case',
  )
}

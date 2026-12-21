// Patient wording never becomes a provider prompt. Match locally against public concepts.
export const concerns = [
  [/kidney stone|renal stone|pathri|पथरी/i, 'Kidney stones'],
  [/burning.{0,12}urin|urinary|peshab|पेशाब|\buti\b/i, 'Urinary symptoms'],
  [/kidney|गुर्द|किडनी/i, 'Kidney concerns'],
  [/stomach|abdomen|pet (?:me|mai|ka|dard)|पेट|acidity|gastric/i, 'Digestive symptoms'],
  [/diarrh|loose motion|दस्त/i, 'Diarrhoea'],
  [/constipat|kabz|कब्ज/i, 'Constipation'],
  [/thyroid|थायर/i, 'Thyroid concerns'],
  [/diabet|high sugar|madhumeh|शुगर|मधुमेह/i, 'Diabetes care'],
  [/blood pressure|hypertension|\bbp\b|ब्लड प्रेशर/i, 'Blood pressure assessment'],
  [/asthma|दमा|अस्थमा/i, 'Asthma follow-up'],
  [/piles|haemorrhoid|बवासीर/i, 'Haemorrhoids'],
  [/pcos|pcod|periods?|menstru|मासिक|पीरियड/i, 'Menstrual health'],
  [/fertility|infertil|बांझपन/i, 'Fertility care'],
  [/depress|anxiety|panic|घबराहट|तनाव|उदासी/i, 'Mental health support'],
  [/insomnia|sleep|neend|नींद/i, 'Sleep problems'],
  [/migraine|माइग्रेन/i, 'Migraine care'],
  [/hair (?:loss|fall)|baal|बाल झड़/i, 'Hair loss'],
  [/acne|pimple|मुंहास|मुहाँस/i, 'Acne'],
  [/allerg|एलर्जी/i, 'Allergy assessment'],
  [/liver|लिवर|जिगर/i, 'Liver concerns'],
  [/arthritis|गठिया|gathiya/i, 'Arthritis care'],
  [/back pain|kamar|कमर|पीठ/i, 'Back pain'],
  [/shoulder|कंध/i, 'Shoulder pain'],
  [/hearing|sunai|सुनाई/i, 'Hearing loss'],
  [/ana?emia|खून की कमी/i, 'Anaemia'],
  [/fatigue|tired|thakaan|thakan|थकान/i, 'Fatigue'],
  [/hernia|हर्निया/i, 'Hernia assessment'],
  [/tremor|parkinson|कंपकंपी/i, 'Tremor assessment'],
  [/cancer|oncolog|कैंसर/i, 'Cancer care'],
  [/child|baby|bachch|bacch|बच्च/i, 'Child health'],
]
export const departments = {
  'General medicine': 'सामान्य चिकित्सा',
  Urology: 'मूत्र रोग',
  Nephrology: 'गुर्दा रोग',
  Gastroenterology: 'पाचन रोग',
  Endocrinology: 'हार्मोन रोग',
  Gynaecology: 'स्त्री रोग',
  Pulmonology: 'श्वसन रोग',
  Psychiatry: 'मानसिक स्वास्थ्य',
  Rheumatology: 'गठिया रोग',
  Oncology: 'कैंसर देखभाल',
  'Infectious diseases': 'संक्रामक रोग',
  Haematology: 'रक्त रोग',
  'Sports medicine': 'खेल चिकित्सा',
  'Emergency medicine': 'आपातकालीन चिकित्सा',
  'General surgery': 'सामान्य सर्जरी',
}

export function practicalQuestion(text, language) {
  const t = (en, hi) => (language === 'hi' ? hi : en)
  const topics = [
    [
      /bill audit|overcharg|extra charge|bill.{0,18}(?:zyada|jyada|check)|बिल.{0,18}(?:ज्यादा|ज़्यादा|जाँच)/i,
      'case',
      'Keep the written quote and itemised final bill. Compare the same room, procedures, tests and quantities. Ask the billing desk for a written reason for each extra charge.',
      'लिखित कोट और मदवार अंतिम बिल साथ रखें। कमरा, प्रक्रिया, जाँच और मात्रा मिलाएँ। हर अतिरिक्त शुल्क का लिखित कारण बिलिंग डेस्क से पूछें।',
    ],
    [
      /book|appointment|slot|discount|अपॉइंटमेंट|स्लॉट|बुकिंग|छूट/i,
      'case',
      'Create a case and choose a procedure to see available partner slots. Check the date, inclusions and exclusions before accepting an offer. A price is locked only after confirmation.',
      'केस बनाकर प्रक्रिया चुनें और उपलब्ध स्लॉट देखें। ऑफ़र स्वीकार करने से पहले तारीख और पैकेज में शामिल व अलग खर्च देखें। पुष्टि के बाद ही कीमत लॉक होती है।',
    ],
    [
      /generic|jan.?aushadhi|जन औषधि|जेनेरिक/i,
      'medicine',
      'Compare the same active ingredients, strength, form and pack size. Ask your doctor or pharmacist before changing a medicine.',
      'एक ही घटक, ताकत, रूप और पैक की कीमत मिलाएँ। दवा बदलने से पहले डॉक्टर या फ़ार्मासिस्ट से पूछें।',
    ],
    [
      /compare|cheap|afford|sasta|budget|सस्ता|बजट|तुलना/i,
      'case',
      'Enter the suggested procedure, city and budget. Compare total cost including tests, travel and follow-up. Ask the hospital for a written quote before booking.',
      'सुझाई गई प्रक्रिया, शहर और बजट दर्ज करें। जाँच, यात्रा और फ़ॉलो-अप समेत कुल खर्च मिलाएँ। बुकिंग से पहले लिखित कोट माँगें।',
    ],
    [
      /^(?:hi|hello|hey|namaste|नमस्ते)[!., ]*$|क्या पूछ|what can you do/i,
      null,
      'I can help compare care costs, explain a test or suggest a department. Try “What does HbA1c mean?” or “How can I compare hospital bills?”',
      'मैं खर्च की तुलना, जाँच का मतलब और विभाग का सुझाव बता सकता हूँ। जैसे “HbA1c क्या है?” या “अस्पताल का बिल कैसे जाँचूँ?”',
    ],
  ]
  const row = topics.find(([re]) => re.test(text))
  return row ? { reply: t(row[2], row[3]), action: row[1], language } : null
}

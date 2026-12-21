// Public test names and URL identifiers from https://medlineplus.gov/lab-tests/
// Never use a free-text match as a remote prompt. Only these canonical IDs cross the boundary.
import tests from './testNames.json' with { type: 'json' }

const common = [
  [
    /\b(?:cbc|complete blood count)\b|सीबीसी/i,
    'CBC counts different types of blood cells.',
    'CBC में अलग-अलग रक्त कोशिकाओं की गिनती होती है।',
  ],
  [
    /\b(?:creatinine|bun|blood urea)\b|क्रिएटिनिन|यूरिया/i,
    'Creatinine and urea are waste products filtered by the kidneys.',
    'क्रिएटिनिन और यूरिया अपशिष्ट पदार्थ हैं जिन्हें गुर्दे फ़िल्टर करते हैं।',
  ],
  [
    /\b(?:alt|ast|sgpt|sgot|ggt|lft|alp)\b|लिवर फंक्शन/i,
    'Liver panels can include enzymes like ALT and AST. Ask how the results fit together.',
    'लिवर की जाँच में ALT और AST जैसे एंज़ाइम देखे जाते हैं। डॉक्टर से पूछें कि नतीजों को साथ में कैसे समझें।',
  ],
  [
    /\b(?:hdl|ldl|cholesterol|triglycerides?|lipid profile)\b|कोलेस्ट्रॉल/i,
    'A lipid panel measures different fats in the blood. Check each item separately.',
    'लिपिड प्रोफ़ाइल में रक्त की अलग-अलग वसा मापी जाती हैं। हर नतीजे की अपनी सीमा देखें।',
  ],
  [
    /\bcrp\b|c.reactive protein|सीआरपी/i,
    'CRP is a marker of inflammation. It cannot identify the cause on its own.',
    'CRP सूजन का संकेतक है। अकेले इससे कारण पता नहीं चलता।',
  ],
  [
    /vitamin[ -]?d\b|विटामिन डी/i,
    'This measures vitamin D in the blood. Check the units and the lab’s own reference range.',
    'यह खून में विटामिन डी का स्तर मापता है। इकाई और उसी लैब की संदर्भ सीमा देखें।',
  ],
  [
    /\bferritin\b|फेरिटिन/i,
    'Ferritin is a protein that stores iron.',
    'फेरिटिन शरीर में आयरन जमा करने वाला प्रोटीन है।',
  ],
]
export function commonExplanations(text, language) {
  return common.filter(([re]) => re.test(text)).map((row) => row[language === 'hi' ? 2 : 1])
}
const extra = {
  'vitamin-b-test': /\bb12\b|विटामिन बी/i,
  'erythrocyte-sedimentation-rate-esr': /\besr\b|ईएसआर/i,
  'estimated-glomerular-filtration-rate-egfr-and-gfr-tests': /\be?gfr\b/i,
  'mcv-mean-corpuscular-volume': /\bmcv\b/i,
  'bilirubin-blood-test': /बिलिरुबिन/i,
  'uric-acid-test': /यूरिक एसिड/i,
  'sodium-blood-test': /सोडियम/i,
  'potassium-blood-test': /पोटैशियम/i,
  'calcium-blood-test': /कैल्शियम/i,
  'troponin-test': /ट्रोपोनिन/i,
  urinalysis: /urine routine|यूरिन टेस्ट/i,
}
const findings = {
  'x-ray': 'X-ray imaging',
  'mri-scan': 'Magnetic resonance imaging (MRI)',
  'ct-scan': 'Computed tomography (CT)',
  ultrasound: 'Ultrasound imaging',
  'fatty-liver': 'Hepatic steatosis',
  'renal-calculus': 'Renal calculus',
  'disc-bulge': 'Disc bulge',
  gallstones: 'Gallstones',
  'pleural-effusion': 'Pleural effusion',
  cyst: 'Cyst',
  fibroid: 'Fibroid',
  nodule: 'Nodule',
  spondylosis: 'Spondylosis',
  hepatomegaly: 'Hepatomegaly',
  osteophyte: 'Osteophyte',
}
export const publicTests = Object.freeze({ ...tests, ...findings })
export const sourceFor = (id) =>
  Object.hasOwn(tests, id) ? 'https://medlineplus.gov/lab-tests/' + id + '/' : null
const localTests =
  /^(?:complete-blood-count-cbc|blood-glucose-test|hemoglobin-test|hemoglobin-a1c-hba1c-test|tsh-thyroid-stimulating-hormone-test|white-blood-count-wbc|red-blood-cell-rbc-count|platelet-tests)$/
const normalize = (text) =>
  ' ' +
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim() +
  ' '
const patterns = Object.entries(publicTests)
  .filter(([id, name]) => !localTests.test(id) && !common.some(([re]) => re.test(name)))
  .map(([id, name]) => {
    const label = name
      .replace(/\([^)]*\)/g, '')
      .trim()
      .replace(/ (?:Blood |Urine )?(?:Tests?|Levels?|Screening)$/i, '')
    const synonyms = [name, label, ...(Object.hasOwn(findings, id) ? [id] : [])]
    for (const [, key] of name.matchAll(/\(([A-Z][A-Z0-9-]{2,8})\)/g))
      if (!['WBC', 'RBC', 'CBC', 'TSH', 'HIV'].includes(key) && !id.includes('in-urine'))
        synonyms.push(key)
    if (id === 'mri-scan') synonyms.push('MRI')
    const words = synonyms
      .filter(
        (x) =>
          x.length >= 3 &&
          !/^(blood|urine|test|drug|stool|screening|vision|hearing|stress|sleep|allergy|pregnancy|health|alcohol|genetic|skin|breath|pain|eye|physical|mental health)$/i.test(
            x,
          ),
      )
      .map(normalize)
    return { id, words }
  })
export function findTerms(text) {
  const normalized = normalize(text)
  return patterns
    .filter(({ id, words }) => extra[id]?.test(text) || words.some((w) => normalized.includes(w)))
    .map(({ id }) => id)
    .slice(0, 4)
}

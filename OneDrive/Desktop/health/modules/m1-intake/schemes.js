// Screen self-reported criteria. No identity numbers or official eligibility decisions.
const senior =
  'https://nha.gov.in/img/resources/English_FAQs_related_to_the_benefits_for_senior_citizens.pdf'
const mp =
  'https://betul.nic.in/scheme/%E0%A4%A8%E0%A4%BF%E0%A4%B0%E0%A4%BE%E0%A4%AE%E0%A4%AF%E0%A4%AE%E0%A5%8D-%E0%A4%86%E0%A4%AF%E0%A5%81%E0%A4%B7%E0%A5%8D%E0%A4%AE%E0%A4%BE%E0%A4%A8-%E0%A4%AD%E0%A4%BE/'
const national = 'https://nha.gov.in/PM-JAY'
const jssk = 'https://nhm.gov.in/nhm_live/index1.php?lang=1&level=3&lid=308&sublinkid=842'
const jsy = 'https://www.nhm.gov.in/nhm_live/index1.php?lang=1&level=3&lid=309&sublinkid=841'
export const portal = 'https://beneficiary.nha.gov.in/'
export function answers(input) {
  const yes = (key) => input[key] === 'yes'
  const pick = (key, values) => (values.includes(input[key]) ? input[key] : '')
  const delivery = input.procedureId === 'P7'
  return {
    age:
      input.age !== '' &&
      input.age != null &&
      Number.isInteger(+input.age) &&
      +input.age >= 0 &&
      +input.age <= 125
        ? +input.age
        : '',
    mp: yes('mp') ? 'yes' : '',
    card: yes('card') ? 'yes' : '',
    assistance: yes('assistance') ? 'yes' : '',
    category: yes('mp') ? pick('category', ['food', 'sambal']) : '',
    setting: pick('setting', ['admission', 'opd']),
    delivery: delivery ? pick('delivery', ['public', 'private']) : '',
    area: delivery && yes('mp') ? pick('area', ['urban', 'rural']) : '',
  }
}

export function screen(input, language = 'en') {
  const a = answers(input)
  const tr = (en, hi) => (language === 'hi' ? hi : en)
  const rows = []
  const seniorMatch = a.age !== '' && a.age >= 70
  const regional = !!a.category
  const nationalMatch = seniorMatch || regional || !!a.card
  const noOPD = a.setting === 'opd'
  const admitted = a.setting === 'admission'
  const publicBirth = a.delivery === 'public'
  const delivery = input.procedureId === 'P7'
  const match = tr('Eligible by your answers', 'आपके जवाबों के अनुसार पात्र')
  const check = tr('Check eligibility', 'पात्रता जाँचें')
  if (nationalMatch || !delivery || !publicBirth) {
    const name = seniorMatch
      ? 'Ayushman Vay Vandana • PM-JAY 70+'
      : regional
        ? 'Ayushman Bharat • MP Niramayam'
        : 'Ayushman Bharat PM-JAY'
    const reason = seniorMatch
      ? tr(
          'The 70+ age criterion is met if this is your Aadhaar age. Income does not affect this criterion.',
          'अगर यह आधार में दर्ज उम्र है तो 70+ की आयु शर्त पूरी है। आय की कोई शर्त नहीं है।',
        )
      : regional
        ? tr(
            'Your reported MP ' +
              (a.category === 'food' ? 'food security slip' : 'Sambal registration') +
              ' matches a listed category. Check that your family is on the list.',
            (a.category === 'food' ? 'खाद्य सुरक्षा पर्ची' : 'संबल पंजीकरण') +
              ' के अनुसार आप सूचीबद्ध श्रेणी में हैं। परिवार का नाम सूची में जाँचें।',
          )
        : a.card
          ? tr(
              'You reported an Ayushman card. Check active status and available balance.',
              'आपने आयुष्मान कार्ड बताया है। कार्ड की स्थिति और शेष राशि जाँचें।',
            )
          : tr(
              'Search the beneficiary list. No reported category match does not rule out other eligibility.',
              'लाभार्थी सूची में अपना नाम जाँचें। आप किसी अन्य श्रेणी में भी पात्र हो सकते हैं।',
            )
    rows.push({
      name,
      reason,
      source: seniorMatch ? senior : a.mp ? mp : national,
      status:
        seniorMatch || regional ? match : a.card ? tr('Card reported', 'कार्ड बताया गया') : check,
      documents: seniorMatch
        ? tr(
            'Use Aadhaar for e-KYC. If you already use another government health scheme, check the choice rules before switching.',
            'आधार से ई-केवाईसी कराएँ। दूसरी सरकारी स्वास्थ्य योजना हो तो बदलने से पहले विकल्प के नियम जाँचें।',
          )
        : a.card
          ? tr(
              'Show your Ayushman card at the hospital help desk. Ask which identity proof to bring.',
              'अस्पताल में आयुष्मान कार्ड दिखाएँ और पहचान प्रमाण की पुष्टि करें।',
            )
          : a.mp
            ? tr(
                'Take Samagra ID and Aadhaar to a Common Service Centre or Ayushman desk for a beneficiary check and card application.',
                'परिवार की समग्र आईडी और आधार लेकर कॉमन सर्विस सेंटर या आयुष्मान डेस्क पर सूची जाँच और कार्ड आवेदन कराएँ।',
              )
            : tr(
                'Check the beneficiary portal or call 14555 for the documents applicable to your state.',
                'राज्य के अनुसार दस्तावेज़ जानने के लिए पोर्टल देखें या 14555 पर कॉल करें।',
              ),
      benefit: noOPD
        ? tr(
            'Standalone outpatient care is excluded. No reduction is assumed.',
            'अलग ओपीडी सेवा शामिल नहीं है। कोई कटौती नहीं मानी गई है।',
          )
        : tr(
            'Up to ₹5 lakh annual family cover for eligible hospital packages. This is a coverage ceiling. Ask an empanelled hospital to confirm your exact package, balance and exclusions.',
            'पात्र अस्पताल पैकेज के लिए परिवार को सालाना ₹5 लाख तक का कवर। यह अधिकतम सीमा है। सूचीबद्ध अस्पताल से पैकेज, शेष राशि और अपवर्जन जाँचें।',
          ),
      portal,
      scenario: Boolean(nationalMatch && admitted && !publicBirth),
      kind: 'pmjay',
    })
  }
  if (delivery) {
    rows.push({
      kind: 'jssk',
      name: 'Janani Shishu Suraksha Karyakram • JSSK',
      source: jssk,
      status: publicBirth ? match : tr('Public facilities only', 'केवल सरकारी संस्थान'),
      reason: tr(
        'For pregnant women delivering at a public health institution.',
        'सरकारी स्वास्थ्य संस्थान में प्रसव कराने वाली गर्भवती महिलाओं के लिए।',
      ),
      benefit: tr(
        'Free delivery including caesarean delivery, with entitled medicines, diagnostics, diet and transport. Confirm local arrangements.',
        'सिजेरियन सहित प्रसव, पात्र दवाएँ, जाँच, भोजन और परिवहन निःशुल्क। स्थानीय व्यवस्था की पुष्टि करें।',
      ),
      documents: tr(
        'Ask the public maternity desk or ASHA about registration and transport. Do not delay urgent care for paperwork.',
        'सरकारी प्रसूति केंद्र या आशा कार्यकर्ता से पंजीकरण और परिवहन पूछें। कागज़ों के लिए आपातकालीन देखभाल में देरी न करें।',
      ),
      scenario: publicBirth,
    })
    if (a.mp) {
      const grant = publicBirth && a.area ? (a.area === 'urban' ? 1000 : 1400) : null
      rows.push({
        kind: 'jsy',
        name: 'Janani Suraksha Yojana • MP',
        source: jsy,
        status: publicBirth ? match : check,
        reason: tr(
          'In MP, government facility deliveries meet the institutional criterion. Accredited private facilities have additional BPL or SC/ST conditions.',
          'मध्य प्रदेश में सरकारी संस्थान में प्रसव की शर्त पूरी होने पर लाभ मिल सकता है। मान्यता प्राप्त निजी संस्थानों में बीपीएल या एससी/एसटी की अतिरिक्त शर्तें हैं।',
        ),
        benefit: grant
          ? tr(
              'Possible cash assistance to the mother after delivery. This is separate from hospital bill savings.',
              'प्रसव के बाद माँ को संभावित नकद सहायता। यह अस्पताल के बिल की बचत से अलग है।',
            )
          : tr(
              'Mother’s benefit for eligible deliveries is ₹1,400 rural or ₹1,000 urban. Check the applicable category.',
              'पात्र प्रसव में माँ को ग्रामीण क्षेत्र में ₹1,400 या शहरी क्षेत्र में ₹1,000 मिल सकते हैं। अपनी श्रेणी जाँचें।',
            ),
        documents: tr(
          'Ask your ASHA to check JSY registration and payment details at the health centre.',
          'आशा कार्यकर्ता से स्वास्थ्य केंद्र में जेएसवाई पंजीकरण और भुगतान विवरण जाँचने को कहें।',
        ),
        grant,
      })
    }
  }
  if (a.assistance)
    rows.push({
      name: tr('Hospital assistance desk', 'अस्पताल सहायता डेस्क'),
      status: check,
      reason: tr(
        'Request a written estimate and ask about charity funds. No grant is assumed.',
        'लिखित कीमत लें और सहायता कोष के बारे में पूछें। कोई अनुदान तय नहीं माना गया है।',
      ),
    })
  return rows
}

// Compare the identical service only. Never subtract a reimbursement schedule or add two schemes.
export function comparison({ quote, remaining, guide, pmjay = false }) {
  const parse = (v) => (/^\d{1,8}(\.\d{1,2})?$/.test(String(v)) ? Number(v) : NaN)
  const low = quote === '' ? guide?.low : parse(quote)
  const high = quote === '' ? guide?.high : low
  const payable = parse(remaining)
  if (
    !Number.isFinite(low) ||
    !Number.isFinite(high) ||
    low <= 0 ||
    high < low ||
    !Number.isFinite(payable) ||
    payable > high
  )
    return null
  const savings = (price) =>
    Math.min(pmjay ? 500000 : Infinity, Math.max(0, Math.round((price - payable) * 100) / 100))
  return { low: savings(low), high: savings(high) }
}

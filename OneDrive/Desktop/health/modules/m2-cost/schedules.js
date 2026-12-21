// Published Tier II reference amounts in INR. No patient contribution is inferred.
const cghs =
  'https://cdnbbsr.s3waas.gov.in/s35679fb79d04e9ed91e292858c54df4e8/uploads/2026/05/202605082140637540.pdf'
const pmjay = 'https://nha.gov.in/img/resources/HBP2022.pdf'
const rows = [
  ['P1', 'OP099', 'Small-incision cataract • per eye, lens excluded', 10251, 12060, 153],
  ['P1', 'OP100', 'Phaco • per eye, lens excluded', 13005, 15300, 153],
  ['P2', 'DP010', 'Simple tooth extraction', 306, 360, 142],
  ['P2', 'DP011', 'Complicated extraction • local anaesthetic, per tooth', 612, 720, 142],
  ['P3', 'DP030', 'Root canal • single root', 1530, 1800, 143],
  ['P3', 'DP031', 'Root canal • multiple roots or canals', 2295, 2700, 143],
  ['P4', 'RI089', 'Brain MRI • without contrast', 2104, 2475, 128],
  ['P4', 'RI090', 'Brain MRI • with contrast', 3825, 4500, 128],
  ['P5', 'RI062', 'Head CT • without contrast', 792, 932, 127],
  ['P6', 'RI034', 'Chest X-ray • one film', 176, 207, 126],
  ['P7', 'OG002', 'Normal delivery • routine newborn care included', 26775, 31500, 182],
  ['P8', 'OR079', 'Diagnostic arthroscopy • general joint category', 26775, 31500, 206],
  ['P8', 'OR080', 'Therapeutic arthroscopy • no implant', 32895, 38700, 206],
  ['P8', 'OR081', 'Therapeutic arthroscopy • with implant', 40545, 47700, 206],
  ['P9', 'LB012', 'Complete haemogram including ESR and smear', 230, 270, 112],
  ['P10', 'PT003', 'Therapeutic exercises • per session', 230, 270, 141],
]
export const schedules = [
  ...rows.map(([procedureId, code, label, low, high, page]) => ({
    procedureId,
    code,
    label,
    low,
    high,
    scheme: 'CGHS 2025',
    source: 'CGHS 2025 · Tier II · semi-private · ' + code,
    url: cghs + '#page=' + page,
  })),
  ...[
    ['P1', 'SE020A', 'Phaco • hydrophobic foldable lens priced separately', 5300, 3000],
    ['P1', 'SE020B', 'Small-incision cataract • rigid lens priced separately', 4700, 1000],
    ['P7', 'SO074A', 'Normal vaginal delivery', 8800, 0],
    [
      'P8',
      'SB036A',
      'Arthroscopic meniscus repair or meniscectomy • wire, crutch and brace separate if needed',
      14100,
      0,
    ],
  ].map(([procedureId, code, label, rate, implant]) => ({
    procedureId,
    code,
    label,
    low: rate,
    high: rate,
    implant,
    scheme: 'PM-JAY HBP 2022',
    source: 'PM-JAY HBP 2022 · Tier II · ' + code,
    url: pmjay,
  })),
  ...[
    ['P1', 'Cataract surgery • technique and lens unspecified', 15000, 60000],
    ['P5', 'CT scan • body region and contrast unspecified', 2000, 8000],
    ['P6', 'X-ray • views unspecified', 450, 5000],
    ['P7', 'Normal delivery • check package inclusions', 15000, 40000],
    ['P9', 'CBC only • other panel tests excluded', 150, 500],
    ['P10', 'Physiotherapy • confirm duration and session count', 300, 1000],
  ].map(([procedureId, label, low, high]) => ({
    procedureId,
    label,
    low,
    high,
    code: 'RK26-' + procedureId,
    scheme: 'Bhopal guide 2026',
    source: 'R.K. Hospital • Bhopal cost guide 2026 • ' + label.split(' • ')[0],
    url: 'https://www.rkhospital.com/cost',
    guide: true,
  })),
]
export const byCode = (code) => schedules.find((x) => x.code === code)
export const referenceFor = (e) => schedules.find((x) => x.source === e?.lineItems?.[0]?.source)
export function lineChecks(text) {
  const results = []
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    // Require a single published code and an explicit unit price, or a plain CODE AMOUNT pair.
    const codes = line.toUpperCase().match(/\b[A-Z]{2}\d{3}[A-Z]?\b/g) || []
    const rate = codes.length === 1 && byCode(codes[0])
    if (!rate || rate.scheme !== 'CGHS 2025') continue
    const match = line
      .trim()
      .match(
        /(?:^\s*[a-z]{2}\d{3}\s+|\bunit(?: price| rate)?\s*[:=]?\s*)(?:INR|₹|Rs\.?)?\s*(\d[\d,]*(?:\.\d{1,2})?)$/i,
      )
    if (!match) continue
    const price = Number(match[1].replaceAll(',', ''))
    if (!Number.isFinite(price) || price <= 0) continue
    results.push({
      row: index + 1,
      code: rate.code,
      price,
      high: rate.high,
      excess: Math.max(0, Math.round((price - rate.high) * 100) / 100),
      url: rate.url,
    })
  }
  return results
}

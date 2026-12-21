// Shared by typed input, dictation and server routes. No network or model dependency.
const limb =
  /(?:हाथ|हथेली|बांह|बाँह|बाजू|कलाई|उंगली|उँगली|कोहनी|कंधा|पैर|पाँव|पांव|टांग|टाँग|घुटना|एड़ी|टखना|हड्डी|हड्डियां|हड्डियाँ)|\b(?:ha+th|haathh|hat+h|ba+hu?|baju|kalai|ungli|pa+ir|pa+on|tang|taang|hadd?i|hand|arm|forearm|wrist|elbow|finger|shoulder|ankle|leg|foot|toe|bone|knee)s?\b/iu
const breakWords =
  /टूट|टुट|टूटा|टुटा|फ्रैक्चर|फ्रेक्चर|दरार|\b(?:broken|broke|snapped|fractur(?:e|ed)|fr[ae]ctur|toot|tut|tuta|toota|tootgaya|tutgaya|tutgyi|tooti|tuti)\b/iu
const injurySign =
  /चोट|गिर ग|मोच|सूजन|एक्सीडेंट|दुर्घटना|\b(?:injur\w*|fell|fall|accident|swollen|sprain\w*|chot|gir gaya|gir gya|sujan)\b/iu
const danger =
  /सुन्न|झनझना|टेढ़|टेढ|नील[ाीे]|हड्डी.{0,14}बाहर|\b(?:numb\w*|tingl\w*|deformed|crooked|bent|blue|purple|sunn|tedh[ai]|neel[ai])\b|sticking out|bone.{0,10}exposed|haddi.{0,12}bahar/iu
const historical =
  /पुरान[ाीे]|पहले.{0,18}टूट|टूट.{0,10}थ[ाीे]|जुड़ (गया|गई)|पहले का|\b(?:old|healed|previous|last year|years? ago|purana|purani|tha|thi|follow up)\b/iu
const current =
  /टूट\s*(?:ग[यईए]|रहा|रही|चुक)|टुट\s*ग|(?:टूटा|टूटी|टूटी हुई|फ्रैक्चर|फ्रेक्चर)\s*(?:है|हु)|\b(?:broke|snapped|my|i|ive|mera|meri|fractured|gaya|gayi|gyi|gya|gai|tutgaya|tootgaya|tutgyi|today|just|suspect)\b|^(?:broken|fractured) /iu

export function injuryRisk(input) {
  if (typeof input !== 'string') return null
  const text = input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’']/gu, '')
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
    .trim()
  if (!text) return null
  const body = limb.test(text)
  const broken = breakWords.test(text)
  if (
    /open fracture|compound fracture|bone.{0,12}sticking out|हड्डी.{0,12}बाहर|haddi.{0,12}bahar/iu.test(
      text,
    ) ||
    ((body || broken) && danger.test(text))
  )
    return 'emergency'
  if (
    !body ||
    !broken ||
    historical.test(text) ||
    /no (?:acute )?fracture|not broken|फ्रैक्चर नहीं|नहीं टूट|नहीं टुट|nahi t[ou]/iu.test(text)
  )
    return null
  if (
    current.test(text) ||
    injurySign.test(text) ||
    /^(?:arm|wrist|leg|hand|bone|foot|hath|haath|pair|हाथ|पैर|कलाई) (?:fracture|broken|फ्रैक्चर|टूट गया|टूट गई)$/iu.test(
      text,
    ) ||
    /मेरा|मेरी|मुझे|आज|अभी|\b(?:toot|tut)\s*(?:gya|gyi|gaya|gayi|gai|h|hai)\b/iu.test(text)
  )
    return 'urgent'
  return null
}

export function boneConcern(text) {
  return (
    (breakWords.test(text) && limb.test(text)) ||
    (limb.test(text) && /दर्द|चोट|मोच|सूजन|\b(?:hurt|pain|dard|chot|sprain|sujan)\b/iu.test(text)) ||
    /फ्रैक्चर|फ्रेक्चर|\bfracture\b/iu.test(text)
  )
}

export const injuryText = {
  hi: 'हड्डी टूटने का शक है तो अभी नज़दीकी अस्पताल के इमरजेंसी विभाग में जाँच कराएँ। ऑर्थोपेडिक डॉक्टर को एक्स-रे की ज़रूरत पड़ सकती है।\nचोट वाले हिस्से को सहारा दें, उसे हिलाएँ नहीं और उस पर वजन न डालें। खुद गाड़ी न चलाएँ।\nसुन्नपन, झनझनाहट, रंग या आकार बदलने, हड्डी बाहर दिखने या तेज़ खून बहने पर तुरंत 112 पर कॉल करें। खर्च या चैट के जवाब के लिए न रुकें।',
  en: 'If you suspect a broken bone, go to a nearby emergency department now. An orthopaedic doctor may need an X-ray.\nSupport the injured limb, keep it still and keep weight off it. Do not drive yourself.\nCall 112 immediately for numbness, tingling, a change in colour or shape, exposed bone or heavy bleeding. Do not wait for a quote or chat reply.',
}

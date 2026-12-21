# Patient Intake & Guidance

Arogya uses a medical term index and built-in navigation rules. The directory contains names and aliases from [MedlinePlus Health Topics](https://medlineplus.gov/all_healthtopics.html), with additional Hindi and Hinglish aliases. Spelling suggestions require confirmation. Unknown health questions use a Groq lookup with public terms or a small set of predefined descriptors. Only approved departments and clarification codes are accepted for this lookup. An identical lookup may reuse the cached answer for up to an hour. This is a routing aid, with no claim of complete disease coverage.

Suspected acute limb fractures trigger immediate local guidance. Severe warning signs route to emergency care. The clinical references are [NHS arm and wrist injuries](https://www.nhs.uk/conditions/broken-arm-or-wrist/) and [NHS leg injuries](https://www.nhs.uk/conditions/broken-leg/). The app uses [India’s 112 service](https://112.gov.in/).

Teammate 1 owns this module. Describe your concern, check schemes and compare medicine prices.

Reads no external contracts. Publishes PatientCase. See the frozen contracts in ../../base/shared.

## Development

Run npm install, copy .env.example to .env, then run npm run seed and npm run dev from the repository root. The default VITE_USE_MOCKS=false uses Express and MongoDB. Set true and restart Vite for standalone fixtures. Intake saves cases and matches scheme leads to patient inputs. File reading is local. Groq chat and summaries require a server key. Use only synthetic data.

Chat accepts text and language, plus an optional prior turn for local follow-up matching. The backend sends Groq only a canonical topic for specialty routing or a standard report term for an impersonal definition. Vaidya AI extracts up to four recognized terms in the browser. POST /reports accepts a terms array of catalog IDs and a language. Unrecognized text stays local. No Groq response is used for prices or individual diagnoses. Test name metadata and link IDs come from the [MedlinePlus medical test directory](https://medlineplus.gov/lab-tests/). Run node --test modules/m1-intake/server/services/groq.test.js to verify the provider boundary.

## Pages

- /intake/chat (patient)
- /intake/form (patient)
- /intake/report (patient)
- /intake/eligibility (patient)
- /intake/generic (patient)
- /intake/case/:caseId (patient)
- /intake/emergency (patient)

## Endpoints

- POST /api/intake/chat (patient)
- POST /api/intake/cases (patient)
- GET /api/intake/cases/:id (patient)
- POST /api/intake/reports (patient)
- GET /api/intake/eligibility/:caseId (patient)
- GET /api/intake/generic (patient)
- GET /api/intake/emergency (patient)

- GET /api/intake/cases and GET /api/intake/procedures

## Collections

Only intake_cases stores patient data. Chat history is transient. Saving a case requires consent. The concern and report are stored together in sealedText. Published drug data and the emergency directory ship with the module. GET /api/intake/capabilities reports whether Groq is configured.

## TODOs

- [ ] Verify scheme and medicine catalogs, add reviewed urgency guidance, and assess OCR accuracy with representative consented samples.

## Eligibility screening

The Schemes page supports a local what-if check. When a case is submitted, screening inputs are stored with the encrypted concern and report. The calculator uses the entered self-pay quote or a matching Bhopal guide range and subtracts the amount the patient expects to pay. Full cashless coverage is a conditional scenario. The screen never confirms enrolment or adds a cash grant to bill savings.

Rules link to [NHA age criteria](https://nha.gov.in/img/resources/English_FAQs_related_to_the_benefits_for_senior_citizens.pdf), [MP Niramayam documents](https://betul.nic.in/scheme/%E0%A4%A8%E0%A4%BF%E0%A4%B0%E0%A4%BE%E0%A4%AE%E0%A4%AF%E0%A4%AE%E0%A5%8D-%E0%A4%86%E0%A4%AF%E0%A5%81%E0%A4%B7%E0%A5%8D%E0%A4%AE%E0%A4%BE%E0%A4%A8-%E0%A4%AD%E0%A4%BE/), [JSY](https://www.nhm.gov.in/nhm_live/index1.php?lang=1&level=3&lid=309&sublinkid=841) and [JSSK](https://nhm.gov.in/nhm_live/index1.php?lang=1&level=3&lid=308&sublinkid=842). Review these sources when updating rules. The public calculator covers selected categories only.

## Voice and photo intake

The intake form and guidance chat support Hindi and English speech recognition when the browser provides the Web Speech API. Patients opt into the browser speech service and can stop recording. Sessions stop after one minute or navigation. Transcripts remain editable and pass through the existing emergency rules. Submission stays disabled until recording ends. Some browsers send audio to a recognition service. CareNav receives only the reviewed text. See [browser support](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition).

Report photos and PDFs use the existing local Hindi-English OCR. An affected-area photo is resized to JPEG and saved inside the case ciphertext. Case lists and module-to-module responses omit the photo. Only the owner can retrieve it. Account deletion removes the ciphertext.

The optional photo review sends the image to Groq after a separate consent. It reports only bounded visible-feature fields and does not establish a diagnosis or safety. Production requires ALLOW_EXTERNAL_AI=true. GROQ_VISION_MODEL defaults to qwen/qwen3.8-27b from [Groq vision documentation](https://console.groq.com/docs/vision). Provider limits and availability still apply.

Run npm run test:media with Vite running. Speech events are simulated in this browser test. Physical microphone operation requires a supported device and browser permission.

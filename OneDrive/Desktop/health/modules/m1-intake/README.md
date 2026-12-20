# Patient Intake & Guidance

Teammate 1 owns this module. Describe your concern, check schemes and compare medicine prices.

Reads no external contracts. Publishes PatientCase. See the frozen contracts in ../../base/shared.

## Development

From the repo root run npm install, copy .env.example to .env, run npm run seed, then npm run dev. With VITE_USE_MOCKS=true the client reads local JSON for sample mode. Set VITE_USE_MOCKS=false and restart Vite for HTTP. Authentication and the optional Groq AI tab always use the server. Use synthetic data only.

Set GROQ_API_KEY in the root .env and restart the server to enable Groq. Both /chat and /reports accept `{provider:"groq", language:"hi"|"en", text:string}` and return `{reply,language}` inside the standard response. Chat accepts up to 1,000 characters and three optional history pairs with text and reply. Reports accept up to 6,000 characters of pasted sample text. The server sends this content to Groq. Leave out all identifying information. Run `node --test modules/m1-intake/server/services/groq.test.js` for offline coverage.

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

## Collections

intake_cases, intake_reports, intake_chats, intake_schemes, intake_generics

## TODOs

- [x] Connect multilingual Groq chat and report text summaries.
- [ ] Validate urgency screening with clinicians.
- [ ] Validate intake and attach patient reports.
- [ ] Show extracted values and source pages.
- [ ] Request eligibility evidence with consent.
- [ ] Search verified medicine prices.
- [ ] Display a saved case with triage status.
- [ ] Show verified nearby emergency services.
- [ ] Review guidance quality in both languages.
- [ ] Persist a user-owned case.
- [ ] Authorize case access.
- [ ] Extract and summarize reports.
- [ ] Apply verified scheme rules.
- [ ] Match by ingredient and strength.
- [ ] Query catalog with coordinates.
- [ ] Complete schemas and validation.

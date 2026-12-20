# Patient Intake & Guidance

Teammate 1 owns this module. Describe your concern, check schemes and compare medicine prices.

Reads no external contracts. Publishes PatientCase. See the frozen contracts in ../../base/shared.

## Development

From the repo root run npm install, copy .env.example to .env, run npm run seed, then npm run dev. With VITE_USE_MOCKS=true the client reads local JSON and only authentication needs the server. Set VITE_USE_MOCKS=false and restart Vite for HTTP. Replace the server stubs with real services inside this module. Use synthetic data only.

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

- [ ] Connect multilingual guidance and urgency screening.
- [ ] Validate intake and attach patient reports.
- [ ] Show extracted values and source pages.
- [ ] Request eligibility evidence with consent.
- [ ] Search verified medicine prices.
- [ ] Display a saved case with triage status.
- [ ] Show verified nearby emergency services.
- [ ] Generate safe bilingual replies.
- [ ] Persist a user-owned case.
- [ ] Authorize case access.
- [ ] Extract and summarize reports.
- [ ] Apply verified scheme rules.
- [ ] Match by ingredient and strength.
- [ ] Query catalog with coordinates.
- [ ] Complete schemas and validation.

# CareNav release checklist

Updated 21 Dec 2026. Tick marks record the last successful check in the specified environment. Keep completed items checked across sessions. Reopen only the affected item when its code, configuration, data source or environment changes, or when a new failure appears. Record the result here instead of repeating unrelated tests.

## Verified locally

- [x] Hindi mobile chat gave urgent local guidance for a suspected broken arm, including a 112 link without an API request. Numbness routed to emergency care. Added regression coverage for Hindi, Hinglish and English injuries, historical injuries, health-topic aliases, spelling suggestions and the privacy boundary for unmatched questions.

- [x] Arogya AI and Vaidya AI now use automatic fallback for recognized medical terms. Seven service checks passed. A mobile Chrome check verified that a fictional report sent only a test ID and language to the app server, with no original text or results. Groq returned definitions in Hindi and English.

- [x] The Vercel Node startup tests confirmed static pages and icons survive missing API settings. Missing secrets return API 503. Valid settings with a temporary replica set returned readiness 200.

- [x] Chrome displayed Arogya AI for rules-based chat and Vaidya AI for browser-based report highlights, including the submit button and result heading. Lint passed for the three changed files.
- [x] Production dependency audit (`npm audit --omit=dev`) reported zero known vulnerabilities on 21 Dec 2026.
- [x] Traced the 401 to the development demo credentials. The repo's demo passwords changed. Atlas still has the matching demo patient and role but rejects the current fixture password. Discovery and document browser tests now use an isolated database. The new login helper returned HTTP 200 using local MongoDB. The original Atlas demo account remains unchanged and still rejects that fixture. It is not required for deployment.
- [x] User confirmed SMTP login, voice input and camera on their device. These checks were not repeated.

- [x] Dev server returned HTTP 200 for `/intake/form`. MongoDB readiness returned `ok: true` at `/readyz`.
- [x] `npm test` passed 19 of 19 tests, including JSON 503 handling for database connection errors.
- [x] `npm run lint` identified a hook error and a cleanup warning in PhotoInput. Both were fixed. Targeted ESLint passed on that file.
- [x] `npm run build` succeeded. The lazy PDF bundle produced a size warning.
- [x] `npm run test:browser` passed the patient journey and extracted text from a non-personal report PNG and PDF.
- [x] `npm run test:media` passed with simulated Hindi dictation in intake and English dictation in chat. It covered multiple phrases, blocking submission during recording and emergency routing.
- [x] The same media test covered photo removal and reselection, JPEG conversion, encrypted case storage, owner retrieval, list exclusion, hospital access denial and account deletion.
- [x] A live Groq vision request with a blue test graphic returned an unclear result. This checks connectivity only.
- [x] `node base/client/test/discovery.js` passed the empty 500 response, retry, request count and session recovery checks.
- [x] `npm run smoke` completed successfully.
- [x] `npm run test:flow` passed the cross-module journey in the earlier local run.
- [x] `npm run test:production` passed locally with a disposable MongoDB replica set and simulated email. It covers cookies, signup and reset OTP, login, role selection, transactions, partner directory and privacy.

## Before public deployment

- [x] Vercel production revision `e605fac` on 21 Dec 2026 at 16:36 IST returned HTTP 200 for the homepage, /livez and /readyz. API startup and the MongoDB ping succeeded. The earlier startup errors ended at 16:25 in the supplied log view. Live email delivery was not tested in this check.

- [ ] Owner plans to rotate exposed credentials at deployment. Configure the production HTTPS origin, isolated MongoDB replica set, JWT secret, report encryption key and SMTP secrets using [the deployment guide](DEPLOYMENT.md). Disable development accounts, previews and mocks.
- [ ] Check secure sessions, sign-out, database connectivity and restore of encrypted records on the deployed host.
- [ ] Check deployment host health and error monitoring. Test the container if deploying with Docker.

## Separate rollout work

- [ ] After deployment and before real patient use, review privacy, consent, third-party processing and clinical safety. Use fictional data until then.
- [ ] Verify hospital partners and have authorized admins publish live rates and slots before accepting bookings.
- [ ] Keep scheme eligibility and savings conditional until independently verified.
- [ ] Obtain authorized de-identified historical bills and validate accuracy before releasing ML price predictions. Continue using sourced indicative estimates meanwhile.

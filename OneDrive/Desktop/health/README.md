# Affordable Care Navigator

CareNav is a bilingual application with MongoDB-backed accounts, patient cases, estimates, audit records, hospital slots, bookings, plans, profiles and reminders. Use non-personal patient information only. The booking catalog and reference tariffs are sample data. The Bhopal directory, historical drug comparisons and public reimbursement schedules link to their sources. This application cannot confirm benefits, diagnose a condition, detect fraud or make an appointment with a real hospital.

## Production configuration

See [Deployment and hospital onboarding](DEPLOYMENT.md) for the separate production startup, database, OTP, browser tests and conditions for a live pilot. Local development mode remains available. The production server disables seeded accounts, mock fallbacks and development-only data.

## Run locally

Vite reloads frontend changes automatically. Restart `npm run dev` after editing backend code or server environment variables. The API runs without Node's dependency watcher so changes inside node_modules cannot repeatedly interrupt requests.

Use Node 24 or 26 with npm workspaces. Run these commands from the repository root in PowerShell.

```powershell
npm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run seed
npm run dev
```

On macOS/Linux use `test -f .env || cp .env.example .env` for the copy step. Keep the example file free of credentials. MONGO_URI takes priority. With MONGO_URI blank, DEV_ATLAS=true connects through MONGODB_URI and selects care_navigator_dev. Production accepts either URI via injected variables and blocks care_navigator_dev. Switching databases does not transfer existing records. Never seed a production database with development users. Open [CareNav](http://localhost:5173). Vite proxies /api to Express at 127.0.0.1 port 5000. Ctrl+C stops both processes. Stop dev before reseeding the local database. Reseeding resets the local passwords and upserts catalog entries.

- A blank MONGO_URI with DEV_ATLAS disabled runs a private loopback MongoDB process via mongodb-memory-server-core, with a persistent WiredTiger directory. Its first launch needs a binary download, about 782 MB on this Windows setup. To skip it, set MONGO_URI to a running development database such as `mongodb://127.0.0.1:27017/care_navigator` before seeding.
- The default data directory and random JWT signing key live under `%LOCALAPPDATA%\.care-navigator` on Windows or `~/.care-navigator` elsewhere. Set JWT_SECRET to override the local key.
- VITE_USE_MOCKS=false uses the server by default. Set true and restart Vite for the original standalone feature fixtures. Authentication and opt-in Groq requests still use the API.
- Development uses known seeded credentials for local tests. Do not deploy it with real personal data or credentials. The map needs internet access to load OpenStreetMap tiles.

## Account verification and password reset

For Gmail run `npm run setup:gmail -- your-address@gmail.com` from an interactive terminal. Enter a [Google app password](https://myaccount.google.com/apppasswords) at the hidden prompt. The command checks SMTP authentication without sending mail. On success it sets the SMTP fields in the ignored root .env and saves an encrypted credential in the local CareNav data directory as gmail.enc. This uses the local vault key. Restart the API after setup. To rotate the password for the same address, run `npm run setup:gmail` again and revoke the old password in Google.

Login uses email and password, with Patient and Hospital admin portal choices. Platform admin has no visible portal choice and must use its separately provisioned credentials. Self-registration always creates patient accounts. Email verification codes are mandatory during signup and password reset, not login. With SMTP_PREVIEW=true and an empty SMTP_HOST the server writes a private preview in `%LOCALAPPDATA%\\.care-navigator\\mail\\latest.eml` on Windows or `~/.care-navigator/mail/latest.eml` elsewhere. This single preview file is overwritten on each local delivery. No email is sent. Preview is disabled in production.

For inbox delivery, set SMTP_PREVIEW=false and fill SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and SMTP_FROM in the root .env. Use 587 for STARTTLS or 465 for implicit TLS with an authorized sender and provider-issued app password or SMTP token. Restart the API. Register a real email that you control before testing delivery. The .test addresses cannot receive external messages. Keep credentials out of chat, screenshots, source control and VITE_ variables.

POST /api/auth/register/code sends a signup code; POST /api/auth/register requires that code with the account details. POST /api/auth/password/reset/code sends a reset code, and POST /api/auth/password/reset requires the code and new password. Codes expire after five minutes, allow five attempts and can be used once. Issuing another code requires a 60-second wait.

## Patient and hospital workflow

1. Sign in as a patient, choose **Start or continue a case** and enter a non-personal concern. Choose a procedure, urgency and budget. Case storage requires consent. OCR reads images and PDFs in-browser with Tesseract and PDF.js, up to 8 MB and five pages. Check the transcription manually.
2. Review the scheme leads and ingredient comparisons. Reported age and card information are screening inputs. Coverage requires verification. The medication index has four published historical pack comparisons, with a source per row. It cannot verify substitutions, stock or today's price.
3. Open **Get cost estimate** and match an exact service code in **Published rates**. Options include historical scheme references, Bhopal guide ranges and any published partner rate cards. For package comparisons choose **Comparison estimate**. **Hospitals** defaults to the public Bhopal directory. **Hospital packages** uses independent facilities, prices and reference ratings. The additional expense allowances are separate. The what-if fields accept confirmed assistance and the verified cost of medicines outside the package. Unverified benefits never reduce the quote automatically.
4. In a separate browser session the hospital admin can post a slot, inclusions, exclusions and a minimum authorized price. **Compare private offers** uses the minimum for every matching case. Budget only determines the patient's private gap. Earlier slots are shown first. Planned cases on the elective reference list (P1, P3, P8 and P10) can compare a 14-day window only after confirming timing with a doctor. These are reference settings and confer no medical clearance.
5. Review the terms, check acceptance and lock the price. The server recalculates the offer and atomically claims the slot. Print the saved snapshot or choose Save as PDF. Hospitals see confirmed reference, slot, price, status and the bill total they enter. There is no external booking, payment or hospital scheduling connection.
6. The hospital can share a reviewed total from a locally read bill. Patients can compare that total or their own bill with a lock or estimate. Repeated lines are highlighted before saving. Only the count, amounts, reference and review result persist. Discrepancies require billing-desk review.
7. Record actual expenses and add in-app reminders in **Care**. No messages are sent by reminders.

## Privacy and operational limits

- Cases use AES-256-GCM for the concern and report text, with a random nonce and user/case binding. The intake module migrates existing case text at startup. Other fields, including city, budget and amounts, are ordinary database fields. Old backups and database history may still contain earlier plaintext.
- Development generates a persistent private key at `%LOCALAPPDATA%\.care-navigator\reports.key` or `~/.care-navigator/reports.key`. Preserve this key securely with any database migration. Production requires `REPORT_KEY` containing the same 32 bytes encoded as 64 hexadecimal characters. Changing it without re-encryption makes old reports unreadable.
- **Delete health profile** clears only profile fields. **Delete all my data** requires the current password, removes the signed-in patient and associated records, releases future slots and invalidates the login. It cannot recall data previously sent to an outside provider, downloaded receipts or backups. Multi-collection changes are not transactional on local standalone MongoDB.
- The safety rules run in the browser and on the API before external AI requests. They are conservative text patterns, can miss symptoms or trigger falsely and have no clinical validation. Only use non-personal data. The emergency screen uses a separate list of published Bhopal emergency departments and a nearby map search. Availability is unknown.
- The server calls module HTTP contracts through `base/server/internalFetch.js`. Missing services may supply fixtures, while authorization failures and unavailable records remain errors. The base account service owns profiles and coordinates module-specific deletion. Live booking requires intake. Use the mock switch to demonstrate that workflow when running Care alone.

## Data references

Emergency instructions use [India ERSS](https://www.mha.gov.in/emergency-response-support-system-erss) and [MedlinePlus emergency signs](https://medlineplus.gov/ency/article/001927.htm). The separate directory links to [Apollo SAGE](https://apollosage.in/departments/emergency-care), [Bansal Hospital](https://bansalhospital.com/departments/emergency-and-trauma/) and [BMHRC](https://bmhrc.ac.in/content/Hindi/2567_1_Services.aspx).

Report explanations use [MedlinePlus CBC](https://medlineplus.gov/lab-tests/complete-blood-count-cbc/) and [lab reference ranges](https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/). Eligibility screening links to the [NHA senior FAQ](https://nha.gov.in/img/resources/English_FAQs_related_to_the_benefits_for_senior_citizens.pdf) and [Madhya Pradesh scheme directory](https://cmhelpline.mp.gov.in/KnowYourEntitleGrid.aspx?pointvalue=0&status=BySchemeFor). Medicine data comes from the [BPPI product book](https://janaushadhi.gov.in/Data/pmbjp-book.pdf#page=5) and [PMBI 2023 comparison](https://janaushadhi.gov.in/pdf/Writeup%20on%209%20year%20journey_15062023.pdf#page=3). The public benchmarks use the [CGHS 2025 Tier II schedule](https://cdnbbsr.s3waas.gov.in/s35679fb79d04e9ed91e292858c54df4e8/uploads/2026/05/202605082140637540.pdf) and [NHA HBP 2022](https://nha.gov.in/img/resources/HBP2022.pdf).

## Optional Groq integration

Set `GROQ_API_KEY` in the root `.env` and restart the API. Never prefix this secret with VITE_. The default model is `openai/gpt-oss-20b`. Set `GROQ_MODEL` to override it. Keep this integration local because development accounts can use the configured quota.

Sign in as a patient, open Guidance → Chat or Report summary and select Groq AI. This opt-in uses Express even when browser mocks are enabled. Use non-personal text only. Chat sends the current message and up to three previous exchanges. Report summary accepts pasted or locally extracted text. Without a key, local chat uses specialty rules and report review highlights values and common lab terms on-device. Groq selects a specialty or report line numbers. Responses are rendered through the same constrained templates. See [the module guide](modules/m1-intake/README.md).

## Local-only development accounts

| Role | Email | Password |
|---|---|---|
| patient | patient@carenav.test | CareLocal123! |
| hospital_admin | hospital@carenav.test | CareLocal123! |
| platform_admin | platform@carenav.test | CareLocal123! |

These known accounts are for local development and automated tests only; never use them in production. Production hospital admins are individually provisioned for a dedicated mailbox, and platform admins must use separately provisioned credentials. Registration creates patients only. Hospital admins see slots, rate cards and bookings. The platform admin can edit the seeded facility directory and view procedures. Seeding restores the catalog.

Try Guidance → New case → Get cost estimate → Find hospitals → Details → View package slots → Accept and lock price → Check bill. Select a facility with an open slot, such as Lakeview Trust Hospital for cataract surgery. Use Hindi or English from the header. Sample records and some option values stay in English.

## Layout

```text
base/
  client/       React shell, module discovery, auth, UI, translations and smoke test
  server/       Express, Mongoose, JWT, loader, seed and tests
  shared/       frozen contracts, synthetic catalog and local development logins
modules/
  m1-intake/    patient intake, reports and guidance
  m2-cost/      estimates, savings and audits
  m3-discover/  search, map, comparison and recommendations
  m4-care/      plans, bookings, profile and hospital tools
```

## Add a page in your module

1. Create a default-exported React component under client/pages. Import components from `@base/ui`, language hooks from `@base/context` and useApi from your own client/api.js. Add en and hi keys to client/i18n.js.
2. Add a lazy entry in client/routes.js with your prefix and allowed roles. For example, in M1 use `{ path: '/intake/history', component: lazy(() => import('./pages/History.jsx')), roles: ['patient'] }`.
3. Add a bilingual nav entry in module.config.js if the page should appear in navigation. Keep the config import-free. The first permitted nav entry supplies the top menu item. The first permitted route supplies the home card. Place parameterized pages after the landing page.
4. Add fixtures to mocks, a request method to client/api.js and a server route under server/routes. Import requireAuth and requireRole from base/server/auth.js. Use asyncHandler and ok from base/server/http.js. Expose the router through server/index.js. Register models with collectionName from base/server/db.js.
5. Restart dev after changing module folders. No shared registration is needed. Missing modules lose their cards and direct links to them show the unavailable-page fallback. Read [CONTRIBUTING.md](CONTRIBUTING.md) and [contracts](base/shared/contracts.md).

## Verification

Run `node base/client/test/discovery.js` with the app running to check empty HTTP responses, retries, request counts and login recovery. Run `npm run test:flow` to verify the integrated APIs against a temporary database. With the client running, `npm run test:browser` checks the patient journey, a PDF and a PNG. Browser tests require Chrome. Run `npm run lint`, `npm test` and `npm run build`. Run `npm run smoke` with dev running, seeded accounts and Google Chrome installed. This Playwright check discovers the current modules, exercises sign-in and role restrictions, reloads Hindi and renders every permitted route at mobile width. Set CHROME_CHANNEL to msedge for installed Edge.

The auth endpoints are POST /api/auth/register, POST /api/auth/login and GET /api/auth/me. Use a Bearer token on protected endpoints. Responses are `{ok:true,data}` or `{ok:false,error:{code,message}}`. See each module README for its endpoints and remaining work.

The optional `npm run test:auth` check uses a temporary MongoDB instance to verify registration, patient-only signup, password handling and profile defaults.

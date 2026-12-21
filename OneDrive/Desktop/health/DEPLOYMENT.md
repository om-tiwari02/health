# CareNav deployment and hospital onboarding

See [the release checklist](CHECKLIST.md) for completed checks and remaining work. Use the commands below for relevant changes.

## Vercel startup

Use the GitHub root directory `OneDrive/Desktop/health`, the Node server start command `npm start` and the build command `npm run build`. Keep the Vercel system environment variables enabled. Set the variables listed below in the Production environment. Set `APP_ORIGIN` to the exact public HTTPS origin, for example `https://health-vert-three.vercel.app`. If omitted on production, the server can use Vercel's `VERCEL_PROJECT_PRODUCTION_URL`.

Set `SMTP_GMAIL_LOCAL=false` and use a new Gmail app password as `SMTP_PASS`. The local encrypted credentials file cannot be used by Vercel. For a fresh database create one private `REPORT_KEY` with 32 random bytes in hex and retain it securely across redeployments. Keep any existing production key for encrypted records. Never put these values in Git or a client variable.

Redeploy after environment changes. The homepage and `/livez` can respond while the API is unavailable. Check `/readyz` for HTTP 200 and inspect the Vercel runtime logs for configuration or connection errors on 503. After a frontend build, the targeted startup tests are `node base/server/test/vercel.integration.js --missing` and `node base/server/test/vercel.integration.js`.

The local developer server runs with development accounts. Use non-personal records until a clinical and privacy review, staff verification, backup restore drill and staging checks are complete. A public listing alone never authorizes appointments.

## Verify the release

Use Node 24 or 26, npm workspaces and Chrome. From the repository root run

```sh
npm ci
npm run lint
npm test
npm run test:auth
npm run test:flow
npm run build
npm run test:production
npm audit
```

The production test uses a disposable MongoDB replica set, a simulated mailbox and a local browser origin. It tests session cookies, registration, role separation, hospital rates, booking rollback, feedback and deletion. It does not test your TLS proxy or deliver a real email. On the local developer stack, run `npm run test:browser`, `node base/client/test/discovery.js` and `npm run smoke` with Vite running.

## Isolated environment

Before opening the pilot, run `npm run test:media` against Vite with Chrome installed. It uses simulated speech and a test image. On the HTTPS staging site, test Hindi and English on a real phone with microphone permission both allowed and denied. Check that typed input still works, that the transcript can be corrected before submission, and that recording stops on navigation. Test a non-personal report photo and PDF, then add, remove and reopen a private test image. Verify that turning off external AI still allows private attachments and hides external review.

Use a fresh deployment database. Rotate exposed login secrets, provider keys and database credentials first. Production starts with `npm start` and reads process variables injected by your host. Keep credentials out of build arguments, Git, client variables and logs. Keep the local development .env separate.

| Setting | Required value or behavior |
| --- | --- |
| APP_ORIGIN | Exact HTTPS origin with no path or trailing slash |
| MONGO_URI | Dedicated MongoDB replica set URI with database name, restricted user and TLS. MONGODB_URI is an alias if MONGO_URI is empty. The development database name care_navigator_dev is blocked in production. Never run the development seed against this database. |
| JWT_SECRET | Independent random secret of at least 32 characters. Generate 32 random bytes or more. |
| REPORT_KEY | Independent random 32-byte key encoded as 64 hex characters. Back it up separately and retain the original for existing records until a tested re-encryption migration. |
| SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM | SMTP account with authorized sender and port 465 or 587. Use a rotated app password with Gmail. |
| SMTP_PREVIEW, SMTP_GMAIL_LOCAL, VITE_USE_MOCKS | Set each to false |
| HOST, PORT | Defaults to 127.0.0.1 and 5000. Containers use 0.0.0.0 with the backend port restricted to the proxy. |
| TRUSTED_PROXY | Only the actual proxy IP or trusted subnet. Configure the proxy to replace inbound forwarding headers. |
| GROQ_VISION_MODEL | Optional photo-description model. Defaults to qwen/qwen3.8-27b. Separate photo consent is required. |
| OSRM_ORIGIN | Optional approved HTTPS routing server. Without it only the external map links are offered in production. |
| ALLOW_EXTERNAL_AI, GROQ_API_KEY, GROQ_MODEL | In Vercel Production a configured server key makes Seva AI available for opt-in chat and report text when the flag is unset. Set ALLOW_EXTERNAL_AI=false to disable external AI. Photo review and other production environments require ALLOW_EXTERNAL_AI=true and a server key. Every external request requires explicit patient consent. Review data handling first and keep personal identifiers out of prompts. |

Deploy behind one HTTPS origin. Forward the original Origin and cookies, block access to the backend port and avoid logging request bodies, query strings, authorization or cookies. The current login throttle is per process. Use an upstream shared limit before scaling horizontally. Production sign-out invalidates all sessions for the account.

The Dockerfile builds the Vite bundle and runs Express as an unprivileged user. Build with `docker build -t carenav .` and inject secrets at runtime. A direct Node deployment uses `npm run build` followed by `npm start`. Check `/livez` for liveness and `/readyz` for a database ping. Verify actual SMTP delivery with an authorized staging mailbox, cookie persistence, sign-out and red-flag handling through the final domain. Monitor service errors and test a restore with the matching report key. Review the public map provider's usage terms before enabling traffic.

## Add a hospital

1. Verify the facility identity, authorized staff contact and agreement covering price locks, cancellations and the booking reference workflow outside the app. Record a non-sensitive approval ID. Check the facility ID and departments in [the directory](base/shared/directory.js).
2. In an operator shell with the deployment environment injected, run `npm run partner -- <facilityId> <dedicated-staff-email> <approval-reference>` with all three placeholders replaced. Use an unused staff mailbox. Existing patient accounts cannot be promoted by this command. No real hospitals ship pre-approved.
3. Staff use Forgot password to verify their dedicated email by OTP and set a password, then select Hospital admin to sign in and enter their own rate cards and dated slots. Verify inclusions, exclusions and the authorized floor price. Confirm an accepted appointment and receipt with the partner before opening the workflow to patients. There is no automatic integration with hospital scheduling software.
4. Staff confirm attendance after the visit. The booking owner can attest attendance and rate once. The app publishes the average after three distinct patients have rated that hospital. Deletion removes the patient's contribution.

## Data limits

Public price schedules are curated snapshots. The [R.K. Hospital guide](https://www.rkhospital.com/cost) has six Bhopal comparison ranges. The [CGHS schedule](https://cdnbbsr.s3waas.gov.in/s35679fb79d04e9ed91e292858c54df4e8/uploads/2026/05/202605082140637540.pdf) and [NHA HBP 2022](https://nha.gov.in/img/resources/HBP2022.pdf) cover specific service codes. The [state HRP list](https://ayushmanbharat.mp.gov.in/uploads/media/List_of_HRPs_Empaneled_Hospital.pdf#page=1) is specialty-specific. Verify current coverage, rates and contact details with the source before rollout. Preserve dated codes when updating rates so earlier estimates stay interpretable. For authorized, de-identified billing histories see [cost dataset requirements](modules/m2-cost/README.md).

Report text and the patient concern are encrypted by the application. Other metadata needs database and backup protection. Account deletion spans separate module calls. Monitor failures, retry incomplete deletion and document backup retention. Clinical review and a privacy review remain necessary before use with real patient data.

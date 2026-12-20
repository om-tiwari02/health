# Affordable Care Navigator

CareNav is a bilingual hackathon scaffold for exploring healthcare costs in Bhopal. Authentication and catalog seeding use MongoDB. Prices, schemes, emergencies and bookings are fictional. Use sample data only. The optional Groq integration sends text to an external AI service. File processing, appointments and notifications remain simulated.

## Run locally

Use Node 22.13+ or a newer supported major with npm workspaces. Run these commands from the repository root in PowerShell.

```powershell
npm install
Copy-Item .env.example .env
npm run seed
npm run dev
```

On macOS/Linux use `cp .env.example .env` for the copy step. Open [CareNav](http://localhost:5173). Vite proxies /api to Express at 127.0.0.1 port 5000. Ctrl+C stops both processes. Stop dev before reseeding the local database. Reseeding resets the demo passwords and upserts catalog entries.

- A blank MONGO_URI runs a private loopback MongoDB process via mongodb-memory-server-core, with a persistent WiredTiger directory. Its first launch needs a binary download, about 782 MB on this Windows setup. To skip it, set MONGO_URI to a running development database such as `mongodb://127.0.0.1:27017/care_navigator` before seeding.
- The default data directory and random JWT signing key live under `%LOCALAPPDATA%\.care-navigator` on Windows or `~/.care-navigator` elsewhere. Set JWT_SECRET to override the local key.
- VITE_USE_MOCKS defaults to true. Set it to false and restart Vite to use the protected Express fixture endpoints. Authentication always uses the server. File fields send only a filename. Module edits and new bookings last for the current view or navigation. Reloading returns to fixture values.
- This demo exposes seeded passwords for quick login. Do not deploy it with real personal data or credentials. The map needs internet access to load OpenStreetMap tiles.

## Optional Groq integration

Set `GROQ_API_KEY` in the root `.env` and restart the API. Never prefix this secret with VITE_. The default model is `llama-3.3-70b-versatile`. Set `GROQ_MODEL` to override it. Keep this demo local because demo accounts can use the configured quota.

Sign in as a patient, open Guidance → Chat or Report summary and select Groq AI. This opt-in uses Express even when browser mocks are enabled. Use fictional text only. Chat sends the current message and up to three previous exchanges. Report summary accepts pasted text only. Sample mode uses fixtures. See [the module guide](modules/m1-intake/README.md).

## Demo accounts

| Role | Email | Password |
|---|---|---|
| patient | patient@carenav.test | CareDemo123! |
| hospital_admin | hospital@carenav.test | CareDemo123! |
| platform_admin | platform@carenav.test | CareDemo123! |

Registration creates patients only. Hospital admins see slots, rate cards and bookings. The platform admin has a working login and an empty tools view because no platform pages were requested.

Try Guidance → New case → Get cost estimate → Find hospitals → Details → View package slots → Book demo slot → Check bill. The primary fixture is a planned cataract case in Bhopal. Use Hindi or English from the header. Sample records and some option values stay in English.

## Layout

```text
base/
  client/       React shell, module discovery, auth, UI, translations and smoke test
  server/       Express, Mongoose, JWT, loader, seed and tests
  shared/       frozen contracts, synthetic catalog and demo logins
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

Run `npm run lint`, `npm test` and `npm run build`. Run `npm run smoke` with dev running, seeded accounts and Google Chrome installed. This Playwright check discovers the current modules, exercises sign-in and role restrictions, reloads Hindi and renders every permitted route at mobile width. Set CHROME_CHANNEL to msedge for installed Edge.

The auth endpoints are POST /api/auth/register, POST /api/auth/login and GET /api/auth/me. Use a Bearer token on protected endpoints. Responses are `{ok:true,data}` or `{ok:false,error:{code,message}}`. See each module README for its endpoints and remaining work.

The optional `npm run test:auth` check uses a temporary MongoDB instance to verify registration, patient-only signup, password handling and profile defaults.

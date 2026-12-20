# Cost Engine & Bill Audit

Teammate 2 owns this module. Explore treatment estimates, savings and final bill checks.

Reads PatientCase and optional Booking. Publishes CostEstimate. See the frozen contracts in ../../base/shared.

## Development

From the repo root run npm install, copy .env.example to .env, run npm run seed, then npm run dev. With VITE_USE_MOCKS=true the client reads local JSON and only authentication needs the server. Set VITE_USE_MOCKS=false and restart Vite for HTTP. Replace the server stubs with real services inside this module. Use synthetic data only.

## Pages

- /cost/estimate (patient)
- /cost/result/:estimateId (patient)
- /cost/optimized/:estimateId (patient)
- /cost/audit (patient)
- /cost/audit/:auditId (patient)

## Endpoints

- POST /api/cost/estimate (patient)
- GET /api/cost/estimate/:id (patient)
- GET /api/cost/procedures (patient)
- POST /api/cost/audit (patient)
- GET /api/cost/audit/:id (patient)

## Collections

cost_rates, cost_estimates, cost_audits, cost_model_meta

## TODOs

- [ ] Prefill from the authorized case and validate inputs.
- [ ] Render live source-backed ranges.
- [ ] Show eligible savings by source.
- [ ] Collect a bill and choose an owned reference.
- [ ] Display discrepancy evidence and review steps.
- [ ] Generate and save ranges.
- [ ] Load an authorized estimate.
- [ ] Load catalog and case context.
- [ ] Accept and compare a bill.
- [ ] Fetch discrepancy report.
- [ ] Complete schemas and validation.

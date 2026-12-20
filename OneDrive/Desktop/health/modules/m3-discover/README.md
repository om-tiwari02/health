# Discovery & Comparison

Teammate 3 owns this module. Find nearby hospitals and compare facilities and packages.

Reads PatientCase, CostEstimate and Slot. Publishes no shared contract. See the frozen contracts in ../../base/shared.

## Development

From the repo root run npm install, copy .env.example to .env, run npm run seed, then npm run dev. With VITE_USE_MOCKS=true the client reads local JSON and only authentication needs the server. Set VITE_USE_MOCKS=false and restart Vite for HTTP. Replace the server stubs with real services inside this module. Use synthetic data only.

## Pages

- /discover (patient)
- /discover/facility/:id (patient)
- /discover/compare (patient)
- /discover/recommend (patient)

## Endpoints

- GET /api/discover/facilities (patient)
- GET /api/discover/facilities/:id (patient)
- POST /api/discover/compare (patient)
- POST /api/discover/rank (patient)

## Collections

discover_facility_meta, discover_rankings

## TODOs

- [ ] Replace local list filters with geolocated catalog queries.
- [ ] Load live facility services and package offers.
- [ ] Compare available packages for the same procedure.
- [ ] Use saved preferences and explain rankings.
- [ ] Query catalog by specialty, location and constraints.
- [ ] Read verified facility details.
- [ ] Validate and compare two to four facilities.
- [ ] Rank using consented case inputs.
- [ ] Complete schemas and validation.

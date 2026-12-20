# Care Plan, Slots & Admin

Teammate 4 owns this module. Manage your care plan, bookings and reminders.

Reads PatientCase and CostEstimate. Publishes Slot and Booking. See the frozen contracts in ../../base/shared.

## Development

From the repo root run npm install, copy .env.example to .env, run npm run seed, then npm run dev. With VITE_USE_MOCKS=true the client reads local JSON and only authentication needs the server. Set VITE_USE_MOCKS=false and restart Vite for HTTP. Replace the server stubs with real services inside this module. Use synthetic data only.

## Pages

- /care/plans (patient)
- /care/plans/:planId (patient)
- /care/booking/:bookingId (patient)
- /care/reminders (patient)
- /care/profile (patient)
- /care/admin/slots (hospital_admin)
- /care/admin/rates (hospital_admin)
- /care/admin/bookings (hospital_admin)

## Endpoints

- GET /api/care/plans (patient)
- POST /api/care/plans (patient)
- GET /api/care/plans/:id (patient)
- PATCH /api/care/plans/:id/steps/:stepId (patient)
- GET /api/care/slots (patient,hospital_admin)
- POST /api/care/slots (hospital_admin)
- POST /api/care/bookings (patient)
- GET /api/care/bookings/:id (patient)
- GET /api/care/bookings (hospital_admin)
- GET /api/care/reminders (patient)
- POST /api/care/reminders (patient)
- GET /api/care/profile (patient)
- PATCH /api/care/profile (patient)
- DELETE /api/care/profile (patient)
- GET /api/care/rates (hospital_admin)
- PATCH /api/care/rates (hospital_admin)

## Collections

care_plans, care_slots, care_bookings, care_reminders, care_rate_cards

## TODOs

- [ ] Connect selected package to a patient plan.
- [ ] Update real steps and spending.
- [ ] Show a saved price lock and terms.
- [ ] Schedule consented reminders.
- [ ] Implement consent and deletion requests.
- [ ] Validate discounted slot prices.
- [ ] Edit facility rate cards.
- [ ] Show hospital bookings only.
- [ ] List owned plans.
- [ ] Create a plan for the case.
- [ ] Load patient timeline.
- [ ] Persist authorized step updates.
- [ ] Fetch available packages.
- [ ] Validate hospital scope and save slot.
- [ ] Reserve an open slot atomically.
- [ ] Fetch price lock for patient.
- [ ] List hospital bookings.
- [ ] Load patient reminders.
- [ ] Schedule a reminder.
- [ ] Read consent preferences.
- [ ] Persist consented profile.
- [ ] Process data deletion request.
- [ ] Load facility rates.
- [ ] Validate and store rate changes.
- [ ] Complete schemas and validation.

# Care Plan, Slots & Admin

Teammate 4 owns this module. Manage your care plan, bookings and reminders.

Reads PatientCase and CostEstimate. Publishes Slot and Booking. See the frozen contracts in ../../base/shared.

## Development

Run npm install, copy .env.example to .env, then run npm run seed and npm run dev from the repository root. The default VITE_USE_MOCKS=false uses Express and MongoDB. Set true and restart Vite for standalone fixtures. Plans, step spending, slots, price locks, reminders, profiles and hospital rates persist in MongoDB. Use only synthetic data.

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

- GET /api/care/my-bookings, GET /api/care/booking-details/:id and GET /api/care/catalog-rates/:id

- GET /api/care/hospital lists the assigned hospital's procedures.
- GET /api/care/offers accepts caseId, optional facilityId and confirmTiming=yes after confirmation. POST /api/care/bookings accepts caseId, slotId, accepted=true, numeric acceptedPrice and the same timing choice.
- PATCH /api/care/slots/:id toggles open or closed for unreserved slots. PATCH /api/care/bookings/:id/bill saves the hospital-entered total only.
- Profile routes proxy the base account API. DELETE /api/account requires password and confirm=true.

## Collections

care_plans, care_slots, care_bookings, care_reminders, care_rate_cards

## TODOs

- [ ] Integrate authorized hospital scheduling and reconciliation, validate slot policies and add opt-in reminder delivery.

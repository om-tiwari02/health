# FROZEN contracts

<!-- FROZEN. Only the lead can change these contracts. -->
Exchange JSON via HTTP. Amounts are INR, IDs are strings and dates are ISO calendar dates. Use `contracts.js` for typed examples. PatientCase urgency accepts emergency, soon or planned. Confidence accepts high, medium or low. Slot status accepts open or booked. Preserve the literal Indicative estimate label.

| Module | Publishes | Reads from others |
|---|---|---|
| M1 | PatientCase | Nothing |
| M2 | CostEstimate | PatientCase, optional Booking |
| M3 | — | PatientCase, CostEstimate, Slot |
| M4 | Slot, Booking | PatientCase, CostEstimate |

Each module owns local JSON fixtures for its dependencies. Never import from a sibling module.

## PatientCase

```json
{
  "caseId": "C101",
  "userId": "demo-patient",
  "problemText": "I would like to compare cataract surgery costs.",
  "language": "en",
  "specialty": "Ophthalmology",
  "procedureId": "P1",
  "urgency": "planned",
  "budget": 20000,
  "city": "Bhopal",
  "reportSummary": "Sample eye consultation report",
  "eligibleSchemes": [
    {
      "name": "Ayushman Bharat PM-JAY",
      "reason": "Demo household match"
    },
    {
      "name": "MP State Assistance",
      "reason": "Sample residence match"
    }
  ]
}
```

## CostEstimate

```json
{
  "estimateId": "E101",
  "caseId": "C101",
  "procedureId": "P1",
  "facilityId": "F1",
  "low": 15000,
  "high": 19000,
  "confidence": "medium",
  "lineItems": [
    {
      "label": "Surgeon & theatre",
      "low": 9000,
      "high": 11000,
      "source": "Demo rate card"
    },
    {
      "label": "Lens",
      "low": 5000,
      "high": 6500,
      "source": "Sample package"
    },
    {
      "label": "Day care",
      "low": 1000,
      "high": 1500,
      "source": "Demo rate card"
    }
  ],
  "additionalExpenses": [
    {
      "label": "Pre-operative tests",
      "low": 400,
      "high": 600
    },
    {
      "label": "Follow-up visit",
      "low": 300,
      "high": 500
    }
  ],
  "label": "Indicative estimate"
}
```

## Slot

```json
{
  "slotId": "S101",
  "facilityId": "F1",
  "procedureId": "P1",
  "date": "2027-03-12",
  "packagePrice": 14500,
  "inclusions": [
    "Lens",
    "Surgery",
    "Day care"
  ],
  "exclusions": [
    "Pre-operative tests",
    "Medicines"
  ],
  "status": "open"
}
```

## Booking

```json
{
  "bookingId": "B101",
  "caseId": "C101",
  "slotId": "S101",
  "lockedPrice": 14500,
  "status": "Confirmed"
}
```
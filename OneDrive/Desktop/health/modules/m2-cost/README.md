# Cost Engine & Bill Audit

Teammate 2 owns this module. Explore treatment estimates, savings and final bill checks.

Reads PatientCase and optional Booking. Publishes CostEstimate. See the frozen contracts in ../../base/shared.

## Development

Run npm install, copy .env.example to .env, then run npm run seed and npm run dev from the repository root. The default VITE_USE_MOCKS=false uses Express and MongoDB. Set true and restart Vite for standalone fixtures. The server calculates indicative estimates, compares available packages, and stores bill comparisons per account. Use only synthetic data.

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

- GET /api/cost/savings/:id

## Collections

cost_estimates and cost_audits. The pricing module computes conditional empirical quantiles from eleven simulated tariff multipliers per category, scaled by the procedure or hospital tariff and room. Bhopal uses P20–P80. Other cities use a wider Bhopal proxy. Confidence is a heuristic based on rate availability, locality, spread and sample size. This is a synthetic estimator with no real claims training or measured accuracy.

## Published benchmarks

The published option uses 16 codes from the [CGHS 2025 Tier II schedule](https://cdnbbsr.s3waas.gov.in/s35679fb79d04e9ed91e292858c54df4e8/uploads/2026/05/202605082140637540.pdf) covering all ten reference procedure families. The two amounts are the non-NABH and NABH semi-private figures. The four [NHA HBP 2022](https://nha.gov.in/img/resources/HBP2022.pdf) codes use Tier II procedure amounts, with implant components kept separate. State adjustments, eligibility, scope and current payments require confirmation. POST /api/cost/estimate accepts rateCode, procedureId, city and optionally caseId. The backend rejects mismatches. A historical scheme figure does not automatically reduce a bill or establish entitlement.

The [R.K. Hospital cost guide](https://www.rkhospital.com/cost) supplies six 2026 comparison ranges for cataract surgery, CT, X-ray, normal delivery, CBC and physiotherapy. They describe broad services across similar Bhopal providers. A printed rate does not reserve an appointment. Partner rates come from the internal Care API. On submission the server reads the current rate again and checks the selected version. Production disables synthetic estimates and automatic savings against non-equivalent packages.

Bill review recognizes a CGHS code followed by a unit price on its own line, or a code with an explicit unit price at the end. For example, `RI089 2500` is a synthetic single-unit example. Check OCR manually. Quantities, ambiguous codes, packages and unmatched charges require individual review. Only the confirmed total, reference, repeated-line count and comparison are saved.

## Optional observed cost estimates

The server reads cost-cohorts.json from the private CareNav data directory at startup. It accepts a JSON array with exactly these fields per group.

| Field | Data |
|---|---|
| city | Bhopal |
| procedureId | P1 through P10 |
| hospital | Government, Charity or Private |
| room | General, Semi-private or Private |
| source | Public provenance label and period, up to 100 characters |
| training | At least 30 positive whole INR amounts |
| validation | At least 10 independent held-out amounts |

Use only authorized, de-identified numeric amounts for comparable episodes with consistent inclusions. Never add names, IDs or free text to the samples. Keep the held-out set independent. The minimum reference sizes do not establish reliability. Each group fits the median and 20th and 80th percentiles. It reports held-out interval coverage and mean absolute error (MAE) of the median prediction. The server exposes summaries only. Missing or invalid files leave observed pricing disabled. No real claims dataset ships with the app. The synthetic unit test exercises this path without measuring real-world performance.

## Import historical amounts offline

Use a private UTF-8 CSV outside the repo with exactly this header and unquoted comma-separated values.

```csv
month,city,procedureId,hospital,room,amount
```

Supply one completed episode per row, a YYYY-MM month, Bhopal, a catalogue procedure ID, the hospital and room categories above and a positive whole-rupee total. Exclude personal details, names, account numbers and document images. Use a consistent definition of charges. Check that no episode appears twice. Keep a separate record of permission, source and dates.

Run `npm run bills -- <private-file> <first-validation-month> --check`. Earlier episodes train the grouped quantile model. The selected month and all later months measure error and coverage. Every group must meet the minimum sample counts above. Compare with a simple baseline and review representativeness before use.

After review, `npm run bills -- <private-file> <first-validation-month> --install` saves group statistics only in the private CareNav directory. It refuses to overwrite an existing cost-model.json. Restart the server to load it. This model takes precedence over the older cost-cohorts.json. Existing reports, patient-entered bills and public price schedules are never added to training automatically.

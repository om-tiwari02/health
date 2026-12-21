# Discovery & Comparison

Teammate 3 owns this module. Find nearby hospitals and compare facilities and packages.

Reads PatientCase and matching care offers. Publishes no shared contract. See the frozen contracts in ../../base/shared.

## Development

Run npm install, copy .env.example to .env, then run npm run seed and npm run dev from the repository root. The default VITE_USE_MOCKS=false uses Express and MongoDB. Set true and restart Vite for standalone fixtures. The catalog, package availability, filters, distance calculations and weighted recommendations use the current case and preferences. Use only synthetic data.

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

- GET /api/discover/facilities accepts optional caseId, procedureId, lat, lng and filters.

## Collections

discover_facility_meta stores sample services and ratings. Rankings are calculated per request. Patient locations and preferences are not cached.

## Data boundaries

The directory uses seven published Bhopal listings in base/shared/directory.js. Each entry carries links to the department and location sources. Sources include [Bansal Hospital](https://bansalhospital.com/medical-departments), [Narmada Health Group](https://www.narmadahealthgroup.com/), the [AIIMS Bhopal guide](https://www.starhealth.in/health-info/aiims-bhopal/) and a [historical MP Police directory](https://phps.mppolice.gov.in/phps/docfld/notifications/Phpsempanelledhospitallist13-08-2024%281%29.pdf). A listing does not certify quality, service availability or current empanelment.

The browser uses mode=directory for real listings. Development retains the default local API for compatibility. The production API always uses published listings. Hospital packages and ratings are isolated by ID. The procedure's catalog specialty takes priority over search filters. Directory ratings, prices and booking availability remain unknown unless independently confirmed. Public review links open Maps externally. Case and procedure ranking puts matching offers first in price order. Other listings use straight-line distance. Only operator-approved partners can supply live cards and slots. Ratings require at least three distinct patients with completed visits. Each patient contributes one mean score per hospital.

POST /api/discover/directions accepts a directory facilityId, approximate lat and lng, and consent=true. Only approximate coordinates are sent to [OSRM](https://routing.openstreetmap.de/about.html). The public service is limited to one request per second for non-commercial use. Travel times exclude live traffic. Production requires an approved OSRM_ORIGIN to enable the inline route estimate. Maps links remain available during outages.

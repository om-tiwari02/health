# Working in parallel

1. Edit only your own /modules/mX-* folder. Never touch /base or another module. The lead owns shared infrastructure.
2. Keep API paths under /api/<module>/..., client routes under /<module>/... and collections under <module>_*.
3. Never import code from another module. Communicate through documented HTTP contracts or links with ?caseId=. Keep dependency fixtures inside your own mocks folder.
4. Contracts in /base/shared are frozen. Request changes from the lead.
5. Use the design system in /base/client/ui for all UI.
6. Add npm packages inside your module's package.json. For example, from the root use `npm install <package> -w @mod/m1-intake --package-lock=false`. The lead regenerates the root lockfile after merging.
7. Work on one branch per module, named m1-intake, m2-cost, m3-discover or m4-care. Pull requests touch only your folder.
8. Register navigation and pages in your own module.config.js and client/routes.js. Never edit shared registration files.

The users, patient_profiles, catalog_procedures and catalog_facilities collections belong to the base. Modules may only read them, except the M4 patient_profiles consent flow. Mock endpoints never write them. Keep fixtures synthetic and update your README and tests as you replace stubs.
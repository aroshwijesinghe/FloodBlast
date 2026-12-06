# NFR smoke notes — Developer B + C

## NFR-PRF-01 (<500 ms Tier-1 ingestion)
Measure server time from `POST /incidents` accept to DB commit **excluding** client offline wait and AI.
Suggested check: Nest interceptor logging `Date.now()` around `IncidentsService.create` before NLP enqueue.

## NFR-PRF-02 (map clustering ≥55 FPS)
Operational Master Tickets must not merge when the map zooms. Visual clustering is client-only.
EOC map should cluster markers by viewport; ticket IDs remain distinct.

## NFR-PRF-03 (500k surge)
HPA config lives in `infrastructure/k8s/nestjs-deployment.yaml` (3–10 replicas, CPU 65%).
Validate with a mixed load of map viewers, reconnecting clients, and pledge POSTs — not a single endpoint flood.

## NFR-I18N / NFR-ACC
Donor/relief/shelter Nest-backed screens use min 48×48 controls.
Extend `apps/web-dashboard/src/i18n/{en,si,ta}.json` for new nav labels as translations land.

## EXTRA-02 Trusted Responder
`DonorPage` shows badge when `floodblast_reputation >= 10` (local hook until reputation API is exposed).

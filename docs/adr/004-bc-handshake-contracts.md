# ADR 004 — Developer B ↔ C Handshake Contracts

## Status
Accepted (Wave 0)

## Context
FloodBlast splits GIS/EOC (Developer B) from relief/shelters/AI (Developer C). Both sides must share stable IDs and enums via `@floodblast/shared-types`.

## Canonical IDs
| ID | Owner | Notes |
|---|---|---|
| `incident_id` (uuid) | Ingestion / B clustering | One citizen observation |
| `ticket_id` (uuid) + `ticket_code` `INC-YYYY-XXXXX` | Developer B | One real-world incident |
| `relief_request_id` (uuid) | Developer C | Need line linked to `ticket_id` |
| `donation.id` (uuid) | Developer C | Partial pledge against a request |
| `safe_place_id` (uuid) | Developer C | Shelter / evacuation centre |

## Module ownership
- **B:** `gis`, `verification`, `tickets`, `admin`, `crons`
- **C:** `relief`, `donations`, `safe-places`, FastAPI `ai-service`

## Verification constants (shared-types)
- Proximity eligible: `VERIFICATION_PROXIMITY_RADIUS_METERS` = 500; hard block > 5 km
- Weights: BASIC +1/−1.5, REGISTERED +2/−2, TRUSTED/ADMIN +10/−10
- Thresholds: VERIFIED ≥ 5, UNVERIFIED ≥ 1, DISMISSED < 0
- Cluster radius: `CLUSTER_RADIUS_METERS` = 75
- Closure vote radius: `CLOSURE_PROXIMITY_RADIUS_METERS` = 1000

## Relief lifecycle (shared-types enums)
Request: `OPEN` → `PARTIALLY_FILLED` → `FULFILLED` → `CLOSED`  
Pledge: `PLEDGED` → `IN_TRANSIT` → `DELIVERED` (or `CANCELLED`)

## AI attachment rule
Incident POST returns after DB persist + ticket link. NLP/transcription run async via `NlpQueue` → `AI_SERVICE_URL` and append `activity_log` timeline rows. Failures never roll back SOS ingestion.

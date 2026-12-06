# ADR-004: Developer B ↔ Developer C integration contracts

> **Status:** Accepted (2026-12-06)  
> **Context:** Three-developer vertical split (`ARCHITECTURE.md` §3). **Developer B** owns GIS, verification, master tickets, and EOC. **Developer C** owns relief, shelters, donations, and the async AI pipeline. Both consume `packages/shared-types` and the same PostgreSQL schema; this ADR freezes cross-boundary IDs and enums so modules can ship independently.

---

## 1. Canonical identifiers

| ID | Type | Owner | Stored in | Human display | Stability rules |
| --- | --- | --- | --- | --- | --- |
| **`incident_id`** | UUID v4 | **B** (create); **A** (client ref) | `incidents.id` | — | Immutable after Tier‑1 `POST /incidents`. AI/media jobs reference this only. |
| **`ticket_id`** | UUID v4 | **B** | `tickets.id`, `incidents.ticket_id`, `relief_requests.ticket_id`, `safe_places.ticket_id` | — | Assigned when clustering/attach runs. Relief/shelter rows **must** use this UUID, not the INC code, for FK integrity. |
| **`ticket_code` / INC-code** | string | **B** | `tickets.ticket_code` | `INC-{YYYY}-{NNNNN}` (e.g. `INC-2026-00042`) | Unique per year; generated in `TicketsService.nextTicketCode()`. Safe for donor UI labels and SMS; resolve to `ticket_id` server-side. |
| **`relief_request_id`** | UUID v4 | **C** | `relief_requests.id` | — | Created by Relief module; always requires valid `ticket_id`. |
| **`donation_id`** | UUID v4 | **C** | `donations.id` | — | FK `relief_request_id` + `donor_id` (`users.id`). |
| **`safe_place_id`** | UUID v4 | **C** | `safe_places.id` | Shelter name | Optional `ticket_id` link when shelter serves a specific incident cluster. |

### ID flow (happy path)

```mermaid
sequenceDiagram
    participant A as Mobile (Dev A)
    participant B as Nest B-domain
    participant C as Nest C-domain
  participant AI as FastAPI (Dev C)

    A->>B: POST /incidents (Tier 1) → incident_id
    B-->>A: 201 incident_id, media pending
    B->>B: Cluster / attach → ticket_id + ticket_code
    B->>AI: Redis nlp:jobs { incident_id } (async)
    AI->>B: PATCH incident NLP fields (by incident_id)
    C->>B: GET /tickets/:id (read ticket_id, district, status)
    C->>C: POST /relief-requests { ticket_id } → relief_request_id
    C->>C: POST /donations { relief_request_id } → donation_id
    B->>C: WebSocket relief:updated (district room) optional fan-out
```

**Merge rule (B):** On `manualMerge`, all `incidents.ticket_id` move to the **target** `ticket_id`. **C** must re-query relief/safe-place rows by `ticket_id` and consolidate or close duplicates; **do not** rewrite `relief_request_id` / `donation_id` in place without an audited migration.

---

## 2. Module ownership

| Nest module / package | Primary owner | Shared DB tables | REST prefix (v1) |
| --- | --- | --- | --- |
| Auth, Users | Shared | `users` | `/auth`, `/users` |
| Incidents, Media, VictimReports | **A** ingest / **B** lifecycle | `incidents`, `incident_media`, `victim_reports` | `/incidents`, `/media`, `/victim-reports` |
| GIS | **B** | PostGIS functions, `admin_boundaries` | `/gis` |
| Verification | **B** | `verifications` | `/verifications` |
| Tickets, Crons (cluster, decay, expiry) | **B** | `tickets`, `activity_log` | `/tickets` |
| Contacts | **A** UX / **B** data | `emergency_contacts` | `/contacts` |
| Relief | **C** | `relief_requests` | `/relief-requests` |
| Donations | **C** | `donations` | `/donations` |
| SafePlaces | **C** | `safe_places` | `/safe-places` |
| Sync | **B** (incidents/tickets pull); **C** extends pull | — | `/sync` |
| WebSocket (`EventsGateway`) | **B** emits `incident:*`; **C** emits `relief:updated` | — | Socket.io district rooms |
| AI workers | **C** | Updates `incidents` by `incident_id` | Internal Redis queue |

`packages/shared-types` is **co-owned**; enum or constant changes require agreement in this ADR or a superseding ADR.

---

## 3. Verification & scoring constants (shared-types)

All B-domain proximity and confidence logic **must** import from `packages/shared-types/src/constants.ts` — no duplicated magic numbers in module code.

### Vote weights (`VERIFICATION_WEIGHTS`)

| User tier | Confirm | Deny |
| --- | ---: | ---: |
| `BASIC` | +1.0 | −1.5 |
| `REGISTERED` | +2.0 | −2.0 |
| `TRUSTED` / `ADMIN` | +10.0 | −10.0 |

Maps to `UserType` in `enums.ts`. Officer weight applies only when `is_trusted_approved === true`.

### Time decay (`DECAY_RATES`)

Per `IncidentCategory`: λ and documented half-life (hours). Score update:

\[
\text{score} = \Big(\sum_i w_i \cdot v_i\Big) \cdot e^{-\lambda (t - t_0)}
\]

### Status thresholds (`CONFIDENCE_THRESHOLDS`)

| Constant | Value | Effect |
| --- | ---: | --- |
| `VERIFIED` | ≥ 5.0 | `IncidentStatus.VERIFIED`; EOC dispatch eligible |
| `UNVERIFIED_MIN` | ≥ 1.0 | Remains unverified band |
| `FADING` | ≥ 0.0 | Semi-transparent map marker |
| `DISMISSED` | < 0.0 | Removed from public map |

### Proximity & clustering

| Constant | Meters | Use |
| --- | ---: | --- |
| `VERIFICATION_PROXIMITY_RADIUS_METERS` | 500 | Verification votes |
| `CLUSTER_RADIUS_METERS` | 75 | `ST_ClusterDBSCAN` (~`CLUSTER_RADIUS_DEGREES`) |
| `CLOSURE_PROXIMITY_RADIUS_METERS` | 1000 | Ticket closure votes |
| `NOTIFICATION_PROXIMITY_RADIUS_METERS` | 2000 | Push prompts (mobile) |

### Ticket auto-expiry (`AUTO_EXPIRY_DAYS`)

Category → days until `auto_expire_at`; `FLOOD` → `null` (manual close). **C** relief boards should hide or mark stale requests when parent ticket is `CLOSED`, `AUTO_EXPIRED`, or `DISMISSED`.

---

## 4. Relief & donation enums (shared-types)

**C** modules and the Donor portal must use these enums verbatim (`packages/shared-types/src/enums.ts`):

### `ReliefRequestType`

`FOOD` · `MEDICAL` · `CLOTHING` · `SHELTER` · `OTHER`

### `MealType` (when `request_type === FOOD`)

`BREAKFAST` · `LUNCH` · `DINNER` — schedule windows from `MEAL_SCHEDULE` in `constants.ts` (Sri Lanka local time).

### `ReliefRequestStatus`

`OPEN` → `PARTIALLY_FILLED` → `FULFILLED` | `CLOSED`

`quantity_fulfilled` increments from confirmed `donations`; partial pledges allowed.

### `DonationStatus`

`PLEDGED` → `IN_TRANSIT` → `DELIVERED` | `CANCELLED`

### Safe place enums (shelter handshake)

- `SafePlaceStatus`: `ACTIVE` | `FULL` | `CLOSED`
- `SafePlaceVerification`: `UNVERIFIED` | `VERIFIED` (officer/EOC verification separate from incident verification)

---

## 5. Async AI attachment rule (non-negotiable)

Tier‑1 incident ingestion **must not** wait on AI or heavy media.

| Step | Owner | SLA / behavior |
| --- | --- | --- |
| 1. `POST /incidents` | **A** → **B** | **&lt; 500 ms** HTTP 201 with `incident_id`; `status` default `UNVERIFIED`; map pin immediately. |
| 2. Enqueue NLP | **B** | `RPUSH nlp:jobs` payload **minimum:** `{ incident_id, district, category, description, created_at }`. |
| 3. AI processing | **C** (FastAPI) | Workers read queue; **no new IDs** created. |
| 4. Write-back | **C** → **B** DB | Update allowed fields only: `voice_transcript`, AI summary fields (future), severity hints — **never** change `incident_id`, `reporter_id`, or `location` without authenticated officer API. |
| 5. Media | **A** + Tus | `incident_media` rows keyed by `incident_id`; `UploadPriority` CRITICAL_1 → LOW_4; completion webhook sets `upload_status` — independent of AI queue. |
| 6. Notify | **B** / **C** | Optional `incident:updated` / district WS after AI write; clients must tolerate stale text until event received. |

**Failure mode:** AI job failure leaves incident unchanged; retriable from queue. **No** rollback of Tier‑1 create.

**Privacy:** AI must not copy `reporter_phone` or `special_notes` into public summary fields; see `docs/security/access-matrix.md`.

---

## 6. Cross-team API contracts (minimum)

### B → C (read)

- `GET /tickets/:ticket_id` — `ticket_code`, `status`, `district`, `total_affected_persons`, `centroid` / `area`
- `GET /incidents?ticket_id=` — aggregate victim counts (not raw `special_notes` on donor-facing paths)

### C → B (write side effects)

- Creating `relief_requests` **requires** `ticket.status` ∉ `{DISMISSED}`; recommend blocking on `CLOSED` / `AUTO_EXPIRED` unless officer override.
- `EventsGateway.broadcastReliefUpdated(district, payload)` — payload includes `relief_request_id`, `ticket_id`, `status`, quantities — **no** `donor_id` in public broadcast.

### Sync pull (`/sync/pull`) — forward compatibility

Current scaffold returns `{ incidents, tickets }` only. **C** will extend the same cursor response with `reliefRequests[]`, `safePlaces[]`, `donations[]` (donor-scoped slice on mobile). New arrays are additive; mobile ignores unknown keys.

---

## 7. Consequences

- **Positive:** B and C can implement modules against frozen UUID FKs and shared enums; donor UI can show `ticket_code` while APIs stay UUID-native.
- **Negative:** Ticket merge requires C-side reconciliation scripts or admin tooling.
- **Compliance:** Access to cross-linked PII fields governed by `docs/security/access-matrix.md`.

## 8. Related documents

- `ARCHITECTURE.md` §§2.4, 2.7, 3, 4
- `docs/adr/001-monolith-first.md` — in-process module calls today
- `docs/adr/003-tus-resumable-uploads.md` — media async path
- `docs/security/access-matrix.md` — field exposure by role
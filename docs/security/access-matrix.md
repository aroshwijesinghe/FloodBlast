# FloodBlast Field-Level Access Matrix

> **Status:** Normative security policy for API/serializer design (Developer C review, 2026-12-06).  
> **Source of truth:** TypeORM entities under `apps/server/src/database/entities/`, `ARCHITECTURE.md` §6, `README.md` FR-USR-03 / FR-USR-11.

## Actor definitions

| Actor | `UserType` / surface | Scope |
| --- | --- | --- |
| **Citizen** | `BASIC` (anonymous device JWT) or `REGISTERED` on **Flutter mobile** | National map read; writes limited to own reports/votes |
| **Donor** | `REGISTERED` on **Donor / Relief portal** (web) | Relief board + own pledges; no EOC governance |
| **Officer** | `TRUSTED` with `is_trusted_approved = true` | District/division operational data; elevated verification weight |
| **EOC** | `ADMIN`, or `TRUSTED` with national EOC roles (e.g. DRSO, District Secretary) on **EOC dashboard** | Nationwide read; vetting, audit, merge/closure |

### Legend

| Symbol | Meaning |
| --- | --- |
| **—** | Must not appear in responses or accepts no write |
| **R** | Read full value |
| **R◦** | Read coarse/public form (map pin, aggregates) |
| **R~** | Read redacted (masked phone, truncated coords, no free-text PII) |
| **R\*** | Read only if condition in **Notes** holds |
| **W** | Create/update per workflow |
| **W\*** | Write own record or role-scoped mutation only |

**Enforcement target:** Nest response DTOs and query filters — not yet applied uniformly in scaffold controllers; new endpoints must match this matrix.

---

## 1. SOS & incident coordinates

SOS reports are normal `incidents` rows: Tier‑1 `location` (PostGIS `Point`, SRID 4326) is written immediately; no separate SOS entity.

| Field / asset | Entity | Citizen | Donor | Officer | EOC | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `location` (lat/lng) | `incidents` | R◦ | R◦ | R | R | Map pins for `UNVERIFIED`+ except `DISMISSED`. Citizen map matches public incident API (bounding-box queries). |
| `location.accuracy` / altitude | API `GeoPoint` | R\* | R\* | R | R | Exposed when client supplied; helps officers prioritize SOS; optional on public cards. |
| `affected_area` polygon | `incidents` | R◦ | R◦ | R | R | Shown when drawn; same visibility as pin. |
| SOS burst GPS (client) | Mobile only | W\* | — | — | — | 15s high-accuracy capture (Dev A); server stores result in `location`. |
| `reporter_id` | `incidents` | — | — | R | R | Never expose to other citizens. Owner sees via own session only. |
| `ticket_id` | `incidents` | R◦ | R◦ | R | R | UUID; donors use it indirectly via relief board. |
| `confidence_score`, `status` | `incidents` | R◦ | R◦ | R | R | Drives pin styling; `VERIFIED` (≥ `CONFIDENCE_THRESHOLDS.VERIFIED`) unlocks responder dispatch UI. |

**SOS coordinate policy:** Precise coordinates are **operationally necessary** on the disaster map (community verification). They are **not** a substitute for exposing reporter identity; pair with phone rules below.

---

## 2. Phone numbers (private by default + opt-in)

| Field | Entity | Citizen | Donor | Officer | EOC | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `reporter_phone` | `incidents` | W\* / — | — | R\* | R\* | Submitted at create; **omitted from all public/list payloads** unless `expose_contact = true` **and** incident `status` ∈ `{VERIFIED, DISPUTED}` **and** reader is Officer or EOC. Reporter always sees own value on `GET` own incident. |
| `expose_contact` | `incidents` | W\* | — | R | R | Opt-in at report time (`ICreateIncident.exposeContact`); default `false` in DB. |
| `phone` | `users` | R\* | R\* | R\* | R | **Self only** (`GET /users/me`). Officers/EOC see phone only for coordination on tickets they are assigned to or when user pledged relief (donor flow). |
| `phone_number`, `secondary_phone` | `emergency_contacts` | R | R | R | R | **Public government/service numbers**, not victim PII. Location-filtered directory. |
| Donor callback phone | Pledge flow / `users.phone` | — | W\* / R\* | R\* | R | Used for `IN_TRANSIT` coordination; not shown on public relief progress bars. |
| `NATIONAL_EMERGENCY_NUMBERS` | constants | R | R | R | R | Static hotlines (117, 119, …); offline-cached on mobile. |

**API rule:** If `expose_contact` is false, serialize `reporterPhone: null` for every caller except the reporter and EOC break-glass (audited).

---

## 3. Medical & victim data

| Field | Entity | Citizen | Donor | Officer | EOC | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Demographic counts (`pregnant_count`, `medical_wounded_count`, `elderly_count`, `disabled_count`, `children_count`, `total_persons`) | `victim_reports` | W\* / R◦ | R◦ | R | R | Citizen **writes** on own incident; public sees **aggregates** on incident/ticket cards, not per-report rows. |
| `special_notes` | `victim_reports` | W\* / R\* | — | R | R | **Medical free text** (insulin, dialysis, etc.). Reporter reads own; **never** in anonymous map payloads. Donor portal shows need severity via `ReliefRequestType.MEDICAL` quantities only. |
| `victim_status` | `victim_reports` | W\* / R◦ | R◦ | R | R | Status enum only on public summaries. |
| `voice_transcript` | `incidents` | R◦ | R◦ | R | R | May contain medical PII from voice; treat like `special_notes` for redaction if AI NER flags health entities (async, Dev C). |
| Medical relief lines | `relief_requests` (`request_type = MEDICAL`) | R◦ | R | R | R | `description` may include supply types; no victim names. |

---

## 4. Officer credentials & identity

| Field | Entity | Citizen | Donor | Officer | EOC | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `nic_number` | `users` | — | — | R\* | R | Self + EOC vetting (`PATCH …/approve-trusted`). **Never** public or donor-visible. |
| `trusted_badge_id` | `users` | — | — | R\* | R | Service/badge ID at registration; EOC verifies against role. |
| `trusted_role` | `users` | — | — | R\* | R | `TrustedUserRole` enum; shown on officer actions in audit metadata. |
| `is_trusted_approved` | `users` | — | — | R\* | W | Pending officers have **no** elevated powers until EOC sets true. |
| `user_type` | `users` | — | — | R | R | Drives `VERIFICATION_WEIGHTS` (Officer confirm/deny = ±10). |
| `reputation_score` | `users` | R◦ | R◦ | R | R | Optional public badge tier; no PII. |
| `last_known_location` | `users` | — | — | R\* | R | Officer device location for dispatch; not citizen-tracked. |
| `device_id` | `users` | — | — | — | R | Anti-abuse / rate limit; admin diagnostics only. |

---

## 5. Relief pledges & donations

| Field | Entity | Citizen | Donor | Officer | EOC | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `relief_requests.id` | `relief_requests` | R◦ | R | R | R | Board lists OPEN / PARTIALLY_FILLED by district/ticket. |
| `ticket_id` | `relief_requests` | R◦ | R | R | R | Join key to Dev B master ticket (`INC-…` code via ticket row). |
| `quantity_needed` / `quantity_fulfilled` | `relief_requests` | R◦ | R | R | R | Progress bars; no donor identities. |
| `request_type`, `meal_type`, `status` | `relief_requests` | R◦ | R | R | R | Enums from `@floodblast/shared-types`. |
| `delivery_location` | `relief_requests` | — | R◦ | R | R | Donor sees approximate delivery point for fulfillment; fine coords Officer+. |
| `requester_id` | `relief_requests` | — | R\* | R | R | Hidden on public board; Officer/EOC for logistics. |
| `donations.id` | `donations` | — | R\* | R | R | Donor sees **own** pledges; EOC sees all for district. |
| `donor_id` | `donations` | — | R\* | R | R | Map to `users.phone` only for active `IN_TRANSIT` coordination. |
| `quantity_pledged`, `status` | `donations` | R◦ | W\* / R\* | W / R | W / R | Aggregate pledged totals public; status updates by donor (own) or officer. |

---

## 6. Safe places (cross-cutting)

| Field | Entity | Citizen | Donor | Officer | EOC | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `name`, `location`, `address` | `safe_places` | R | R | R | R | Public shelter directory. |
| `capacity`, `current_occupancy` | `safe_places` | R | R | R / W | R / W | Officers update occupancy (Dev C module). |
| `facilities_description` | `safe_places` | R | R | R | R | No personal data. |
| `ticket_id` | `safe_places` | R◦ | R◦ | R | R | Optional link to incident cluster. |

---

## 7. Verification & anti-abuse (location-adjacent PII)

| Field | Entity | Citizen | Donor | Officer | EOC | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `voter_location` | `verifications` | W\* / — | — | W / R | R | Voter submits; **never** return other voters' raw GPS to citizens. |
| `distance_to_incident` | `verifications` | — | — | R | R | Audit / abuse investigation. |
| `vote`, `voter_weight` | `verifications` | R◦ | — | R | R | Aggregate counts on incident cards; per-vote detail EOC only. |

Proximity gates: `VERIFICATION_PROXIMITY_RADIUS_METERS` (500 m vote), `CLOSURE_PROXIMITY_RADIUS_METERS` (1000 m closure vote).

---

## 8. Audit logs

| Field | Entity | Citizen | Donor | Officer | EOC | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `activity_log.*` | `activity_log` | — | — | R\* | R | **EOC/ADMIN** full history. Officers: ticket-scoped entries where `user_id` is self or `ticket.district` matches assignment. |
| `metadata` (jsonb) | `activity_log` | — | — | R\* | R | Must **not** store raw phone, NIC, or `special_notes`; store IDs and action enums only. |
| `action` | `activity_log` | — | — | R\* | R | e.g. `TICKET_MERGE`, `TICKET_CLOSURE_VOTE`, `TICKET_CLOSURE_REQUEST`. |

Citizens and donors **must not** receive audit streams (including WebSocket). EOC UI is the primary consumer (`ARCHITECTURE.md` §2.2).

---

## 9. Media & async AI attachments

| Field | Entity | Citizen | Donor | Officer | EOC | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `storage_url`, `thumbnail_url` | `incident_media` | R\* | R◦ | R | R | Presigned URLs; MIME-validated. |
| AI-derived fields on incident | `incidents` | R◦ | R◦ | R | R | e.g. enriched `voice_transcript`, urgency — subject to medical redaction rules above. |

---

## 10. Implementation checklist (serializers)

1. **Default deny** for `reporter_phone`, `nic_number`, `trusted_badge_id`, `special_notes`, `voter_location`, `activity_log`, and `donor_id` on anonymous/cross-user routes.
2. **Gate** `reporter_phone` on `expose_contact === true` and responder role.
3. **Split DTOs:** `IncidentPublicDto`, `IncidentResponderDto`, `IncidentOwnerDto`.
4. **Log** EOC break-glass contact reveals in `activity_log` (`action: CONTACT_REVEAL`).
5. Align mobile Drift cache with **public** shapes only; never persist other users' phones or medical notes locally.

---

## References

- `apps/server/src/database/entities/incident.entity.ts` — `reporter_phone`, `expose_contact`, `location`
- `apps/server/src/database/entities/victim-report.entity.ts` — `special_notes`
- `apps/server/src/database/entities/user.entity.ts` — officer credential columns
- `apps/server/src/database/entities/donation.entity.ts`, `relief-request.entity.ts`
- `apps/server/src/database/entities/activity-log.entity.ts`
- `packages/shared-types/src/constants.ts` — proximity and confidence thresholds
- `ARCHITECTURE.md` §6 — PII exposure mitigation
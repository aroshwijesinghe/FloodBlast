# FloodBlast board

This is the backlog mirror. GitHub issues are the live status once a row leaves `suggested`. If a label and this file disagree, the label wins and the PM fixes the row.

Status values: `suggested`, `backlog`, `design`, `ready`, `in-progress`, `in-qa`, `changes-requested`, `approved`, `merged`. See [`WORKFLOW.md`](WORKFLOW.md).

`FB-101`–`FB-105` are **suggestions**. They are not scheduled and they have no GitHub issue. The PM promotes one only after the owner wants it. Developers do not branch from a `suggested` row. The next free id after these reservations is **`FB-106`**.

| ID | Title | Status | Owner | Area | SRS | Branch | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FB-101 | One-tap SOS from the phone | suggested | pm | mobile | FR-REP-02, FR-USR-01, NFR-BAT-02 | — | Suggestion. `apps/mobile/lib/features/sos/` is still `// TODO: implement`. |
| FB-102 | Resumable photo upload after the text report | suggested | pm | server, mobile | FR-REP-03, FR-REP-04 | — | Suggestion. Media module and `tus_uploader.dart` are stubs. ADR-003. |
| FB-103 | Report a blocked road and warn within 2 km | suggested | pm | server, mobile, web | FR-ROA-01, FR-ROA-02, FR-ROA-03 | — | Suggestion. Split before anyone codes. Server module is a stub and is not in `AppModule`. |
| FB-104 | Shelter list on the phone | suggested | pm | mobile | FR-SAF-01, FR-SAF-02, FR-SAF-03 | — | Suggestion. Nest `SafePlacesModule` already exists. Mobile feature is a stub. |
| FB-105 | Run the unit checks on pull requests into dev | suggested | pm | infra | — | — | Suggestion. No `.github/workflows` yet. |

## FB-101 — One-tap SOS from the phone

**Suggestion, not scheduled.**

A citizen in the Flutter app can ask for help without filling the multi-step incident form. `apps/mobile/lib/features/sos/sos_screen.dart`, `widgets/sos_button.dart`, and the SOS BLoC files contain only `// TODO: implement`. The SRS calls this FR-REP-02: one tap packages GPS, timestamp, and a "Trapped / Urgent Help" signal. FR-USR-01 says this must work without an account. NFR-BAT-02 describes a short high-accuracy GPS burst, then the chip powers down; the tech lead decides how much of that power policy is in this ticket versus a follow-up.

Draft acceptance criteria for the PM to rewrite when this is accepted:

- From the running Flutter app, a single control sends a report without a category picker, a description field, or a photo step.
- The payload that leaves the phone includes latitude, longitude, a timestamp, and a fixed urgent-help description.
- A second tap while the first request is in flight does not create a second report.
- The control has a visible Sinhala and Tamil label as well as English (`l10n/app_en.arb`, `app_si.arb`, `app_ta.arb`).
- `flutter analyze` from `apps/mobile` passes.

Out of scope for this suggestion: voice notes, photo upload, the Nest dedup cluster, and push notifications (`fcm_service.dart` is also a stub).

## FB-102 — Resumable photo upload after the text report

**Suggestion, not scheduled.**

FR-REP-04 says the text and GPS report is stored even when the photo never finishes, and the image catches up in resumable chunks (Tus, ADR-003, MinIO already defined in `infrastructure/docker-compose.yml`). Today `apps/server/src/modules/media/` (`media.controller.ts`, `media.service.ts`, `tus.server.ts`) and `apps/mobile/lib/core/media/tus_uploader.dart` are stubs. The media module is not imported from `apps/server/src/app.module.ts`, so registering it is part of the work, not a drive-by.

Draft acceptance criteria:

- A Tier-1 incident (text, category, GPS) is stored and visible when the photo upload never starts.
- A photo upload that stops mid-way can continue from the last acknowledged chunk against MinIO, without creating a second incident.
- When the upload finishes, the incident's media state is distinguishable from the pending state (the SRS names `MEDIA_PENDING` and `MEDIA_AVAILABLE`).
- The unauthenticated and authenticated callers follow the design the tech lead writes against the existing JWT guard. Zero-login reporting stays possible for the text tier.
- `cd apps/server && npm test` passes, including a new spec for the pending-versus-available transition that does not require a live MinIO.

Out of scope: video (Tier 4), Whisper transcription, and the SMS gateway.

## FB-103 — Report a blocked road and warn within 2 km

**Suggestion, not scheduled.** This is three surfaces. The tech lead should split it before a developer starts.

FR-ROA-01..03: categorize a road problem (broken, flooded, fallen tree, rockfall, bridge), show the affected segment, and warn someone within 2 km of a verified hazard. The server folder `apps/server/src/modules/road-hazards/` is a stub and is not registered in `AppModule`. The phone folder `apps/mobile/lib/features/road_hazards/` is a stub. The dashboard already has `apps/web-dashboard/src/components/road-hazards/RoadHazardOverlay.tsx` and `BlockageIndicator.tsx`, which a design should reuse rather than replace.

Draft acceptance criteria, to be split across child tickets:

- An API client can create a road hazard with a category from the SRS list and a linestring or an equivalent start/end the design names.
- A verified hazard is returned for a point 1.5 km away and is absent for a point 3 km away.
- The phone shows a warning banner when the device position falls inside that radius (`hazard_warning_banner.dart` is the stub to fill).
- The dashboard overlay can show the same hazard without a second data model.

Out of scope: routing engines and turn-by-turn navigation. The warning is a proximity alert, not a reroute.

## FB-104 — Shelter list on the phone

**Suggestion, not scheduled.**

Officers can already track shelters on the server (`SafePlacesModule` is imported in `AppModule`; `GET /safe-places` is open) and on the web (`SafePlacesPage`, `demo/ShelterDirectory.tsx`). A citizen on the phone cannot. `apps/mobile/lib/features/safe_places/` (BLoC, screens, `facility_chip.dart`, `occupancy_card.dart`), `lib/data/repositories/safe_places_repository.dart`, and the Drift safe-place table/DAO are stubs. The list payload includes `name`, `capacity`, `current_occupancy`, a computed `available`, and `status` (`FULL` when occupancy meets capacity). Facility flags are not columns: `audit` stores them as JSON in `facilities_description` (`drinking_water`, `backup_power`, `toilets`, `kitchen`, `medical_post`, `wheelchair_accessible`). FR-SAF-01..03.

Draft acceptance criteria:

- The phone lists shelters from `GET /safe-places`, showing name, occupancy, capacity, and `available`.
- When `facilities_description` is the audit JSON, the detail screen shows those facility flags (`safe_place_detail_screen.dart`).
- A shelter whose status is `FULL` is visibly full.
- Labels exist in `app_en.arb`, `app_si.arb`, and `app_ta.arb`.
- `flutter analyze` passes.

Out of scope: the offline Drift cache (`safe_places_dao.dart` can stay a stub unless the tech lead puts it in the task), officer editing of occupancy, and the food-queue screen.

## FB-105 — Run the unit checks on pull requests into dev

**Suggestion, not scheduled.**

Nothing under `.github/workflows` runs today, so QA and the git agent rely on pasted command output. The checks that already exist and do not need Docker:

- `cd apps/server && npm test` (Jest; mocked repositories).
- `cd apps/web-dashboard && node --test demo-api/relief.test.mjs` and `npm run build`.
- `cd apps/ai-service && python -m pytest tests/test_classifier.py`. Pytest is not in `requirements.txt`. `tests/test_whisper.py` and `tests/test_dedup.py` are comments only and must not fail the job.

Draft acceptance criteria:

- A pull request targeting `dev` runs those three checks in GitHub Actions.
- A failure on any of them marks the workflow failed.
- The workflow does not start PostGIS, Redis, or MinIO.
- `npm run lint` inside `apps/web-dashboard` is not a required step. That package has a lint script and no ESLint config.
- The workflow file lives under `.github/workflows/` and does not change application code.

## Parked observations

Not tickets. The PM can turn one into `FB-106` or later.

- `apps/mobile/lib/main.dart` still has TODOs for GetIt, Drift, and GPS permission startup. Relief, verification, and notification features on the phone are stubs, including `fcm_service.dart` and `local_notifications.dart`.
- `apps/server/src/modules/notifications/` (FCM and SMS) and `victim-reports/` are stubs and are not registered in `AppModule`. The root `.env.example` names a Dialog/SLT SMS gateway; the demo donor login returns the OTP in the local response instead of sending it.
- `apps/web-dashboard/src/main.tsx` mounts `Demo`. `App.tsx` is the routed EOC shell and is not what `npm run dev:web` serves.
- `apps/web-dashboard/.env.example` sets `VITE_API_URL=http://localhost:3000/api`, while Nest has no global prefix and `apiClient.ts` defaults to `http://localhost:3000`.
- `README.md` still lists the AI phase as upcoming. On `dev`, `apps/ai-service` already serves classify, transcribe, dedup, summarize, and forecast routers, with a real rule-based classifier and placeholder Whisper/dedup tests.
- Web `npm run lint` has no ESLint config file in the tree.

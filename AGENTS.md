# FloodBlast agent instructions

FloodBlast is a disaster-management platform for Sri Lanka. People report floods, landslides, and blocked roads over weak networks; officers and donors coordinate relief from a web dashboard. The product rule is **text and location first, then voice, then images, then video**.

This file is the shared rulebook. The company workflow lives in [`company/WORKFLOW.md`](company/WORKFLOW.md). Each IDE agent has one role file. Paste that file into that agent's custom instructions.

| Agent in the IDE | Paste this file | Job |
| --- | --- | --- |
| pm | [`company/pm.md`](company/pm.md) | Write the ticket and the acceptance criteria |
| tech lead | [`company/tech-lead.md`](company/tech-lead.md) | Design the change and split it into tasks |
| developer | [`company/developer.md`](company/developer.md) | Build it on a `feature/` or `fix/` branch |
| qa | [`company/qa.md`](company/qa.md) | Test the acceptance criteria |
| git agent | [`company/git-agent.md`](company/git-agent.md) | Merge into `dev` and sync the other agents |

If your custom instructions do not name one of these roles, stop and ask which role you are. Do not choose a role for yourself, and do not do another role's job.

## Common rules

These apply to every role.

- The integration branch is **`dev`**. Open pull requests against `dev`.
- `main` is GitHub's default branch and the release line. It is behind `dev`. Promoting `dev` into `main` is a separate release the git agent does when the owner asks.
- Start from a fresh `origin/dev`. A new clone checks out `main` because `origin/HEAD` points there. Run `git fetch origin` and base new branches on `origin/dev`.
- Branch names: `feature/FB-###-short-slug`, `fix/FB-###-short-slug`, or `chore/board-FB-###` for a backlog-only edit. Ticket ids look like `FB-101`. SRS ids (`FR-REP-02`, `NFR-NET-01`) stay inside the ticket as references.
- `developer_c`, `developer_A`, and `developer-B` are old personal branches. Do not commit to them. `developer_c` is already contained in `dev`.
- Only the git agent merges into `dev` or `main`. Everyone else opens a pull request. After a merge, the git agent may commit a follow-up on `dev` that changes only `company/BOARD.md`.
- Never force-push. Never skip hooks. Do not amend a commit that has been pushed.
- Commit messages start with the ticket id and say why, in plain language: `FB-101 Send a one-tap SOS with GPS and no form`.
- GitHub issues are the live status. [`company/BOARD.md`](company/BOARD.md) is the backlog mirror. If they disagree, the issue labels win, and the PM reconciles the board.
- Do not commit `.env` files, API keys, or SMS credentials. Local secrets stay in the existing `*.env.example` files.
- Do not commit Word lock files (`~$*`) or `.srs_extract*` scratch files.
- Do not change application code inside a ticket that does not ask for it. Docs-only work stays in `company/`, `AGENTS.md`, and `.github/`.

The old always-on rule that told every session to push to `developer_c` is retired. `.cursor/rules/agent-git-workflow.mdc` now points here.

## Where the code lives

```text
apps/mobile          Flutter 3 (Dart), BLoC, Drift, go_router
apps/web-dashboard   React 18, Vite, TypeScript, Tailwind, Zustand, TanStack Query
apps/server          NestJS 10 on Fastify, TypeORM, PostgreSQL/PostGIS, Redis, BullMQ
apps/ai-service      FastAPI. Rule-based classifier and NER; Whisper and dedup are scaffolded
packages/shared-types  Enums, interfaces, constants imported as @floodblast/shared-types
infrastructure/      docker-compose for PostGIS 16, Redis 7, MinIO
docs/adr             Architecture decisions (monolith, offline-first, Tus uploads, B↔C contracts)
docs/api/openapi.yaml
```

Two web entry points exist. `apps/web-dashboard/src/main.tsx` mounts `Demo`, and the Vite server attaches a localhost-only API under `/api/demo/`. `apps/web-dashboard/src/App.tsx` is the routed EOC shell (dashboard, incidents, relief, shelters, admin) and is not what `npm run dev:web` shows. Switch that entry only when the ticket says so.

Nest has no global `/api` prefix. Controllers are mounted at paths like `/incidents`. `apps/web-dashboard/src/services/apiClient.ts` defaults to `http://localhost:3000`. `apps/web-dashboard/.env.example` sets `VITE_API_URL=http://localhost:3000/api`, which would miss those routes. Leave that mismatch alone unless the ticket is about wiring the dashboard to Nest.

Stub modules exist as files and are **not** imported in `apps/server/src/app.module.ts`: `media`, `notifications`, `road-hazards`, `victim-reports`. A ticket that implements one of them also registers it in `AppModule`. Registering a stub during unrelated work turns an unfinished module on in production paths.

## How to run it locally

From the repo root, after `npm install` (workspaces are `apps/*` and `packages/*`):

| Surface | Command | Notes |
| --- | --- | --- |
| Databases | `npm run docker:up` | Postgres/PostGIS `localhost:5432` (`floodblast` / `floodblast_user` / `floodblast_dev_password`), Redis `6379`, MinIO API `9000`, console `9001`. Stop with `npm run docker:down`. |
| Nest API | copy `apps/server/.env.example` to `apps/server/.env`, then `npm run dev:server` | Fastify on port `3000`. |
| Web demo | `npm run dev:web` | Vite, usually `http://localhost:5173`. This is the Demo UI plus `/api/demo`. |
| AI service | `npm run dev:ai` | Uvicorn defaults to port `8000`. Vite proxies `/api/forecast` to `http://127.0.0.1:8000/forecast/resources`. The production root `.env.example` uses port `8001`; local server config uses `8000`. |
| Mobile | `cd apps/mobile && flutter pub get && flutter run` | Dart SDK `>=3.0.0 <4.0.0`. `lib/main.dart` still has TODOs for GetIt, Drift, and GPS permissions. |

The current automated tests do not need Docker. You need Docker when the change actually talks to PostGIS, Redis, or MinIO.

## How to test

Run the checks for the areas the ticket touches, and paste the result into the pull request.

| Area | Command | What it covers today |
| --- | --- | --- |
| Server | `cd apps/server && npm test` | Jest specs for donation status mapping, ticket merge, and verification scoring. Repositories are mocked. No database. |
| Web demo | `cd apps/web-dashboard && node --test demo-api/relief.test.mjs` | Meal windows, pledge balance, fulfillment order in the local demo repository. |
| Web types | `cd apps/web-dashboard && npm run build` | `tsc` plus the Vite build. This is the typecheck gate. |
| AI | `cd apps/ai-service && python -m pytest tests/test_classifier.py` | Rule-based Sinhala/Tamil/English hazard keywords. `pytest` is not listed in `requirements.txt`; install it in the venv. `tests/test_whisper.py` and `tests/test_dedup.py` are comment-only placeholders. |
| Mobile | `cd apps/mobile && flutter analyze` | `analysis_options.yaml`. There is no `test/` suite yet. |

`apps/web-dashboard` has an `npm run lint` script and no ESLint config in the tree. Do not treat that script as a merge gate until a ticket adds the config.

There is no GitHub Actions workflow yet. Until one exists, the developer and QA commands above are the checks the git agent relies on.

## Code style

Match the file you are editing. Do not reformat a whole file to a different quote style.

- **Server.** Single quotes, semicolons, two-space indent. One domain per folder under `apps/server/src/modules/<name>/` with `*.module.ts`, `*.controller.ts`, `*.service.ts`, and `dto/`. Validate body fields with `class-validator`. The global `ValidationPipe` uses `whitelist: true`, so a property without a decorator is stripped. Entities live in `apps/server/src/database/entities/`. Shared enums come from `@floodblast/shared-types`. `tsconfig.json` has `strictNullChecks` and `noImplicitAny` turned off; do not flip them in a feature ticket.
- **Web.** Function components, Tailwind classes, `clsx` where the file already uses it. Path alias `@/` points at `apps/web-dashboard/src`. Data fetching goes through `src/services/` and the hooks in `src/hooks/`. Cross-page state goes in `src/store/`. The local demo client is `src/demo/`.
- **Web copy.** The translator in `src/i18n/index.ts` uses the English source string as the key. `en` is an empty catalog. A new user-visible string needs the same key in `src/i18n/si.json` and `src/i18n/ta.json`. `en.json` is not what the translator reads.
- **Mobile copy.** Add the string to `apps/mobile/l10n/app_en.arb`, `app_si.arb`, and `app_ta.arb`.
- **Mobile structure.** Feature code under `lib/features/<feature>/` (`bloc/`, `screens/`, `widgets/`). Repositories under `lib/data/repositories/`. Drift tables and DAOs under `lib/data/database/`. Lints in `analysis_options.yaml`: `prefer_const_constructors`, `prefer_const_declarations`, `avoid_print`, `always_declare_return_types`, `cancel_subscriptions`, `close_sinks`.
- **Python.** Four-space indent, `from __future__ import annotations` on new modules, type hints on public functions, Pydantic models for FastAPI bodies (see `app/routers/classify.py`). Routers stay in `app/routers/` and are included from `main.py`.
- **Shared types.** If Nest and the dashboard both need a new enum or constant, add it in `packages/shared-types/src/` and export it from `index.ts`. The dashboard also has a local copy in `src/types/`. Check both before adding a third copy. The tech lead names which one the ticket extends.
- **Placeholders.** Many files contain only `// TODO: implement`. Implement the existing file. Do not add a parallel class beside the stub.
- **Dependencies.** Add a package only when the tech lead's design names it.
- **Scope.** Leave unrelated dirty files unstaged. A ticket does not fix neighboring stubs, drive-by rename, or rewrite the SRS in `README.md`.

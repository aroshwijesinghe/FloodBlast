# FloodBlast company workflow

Five IDE agents build this repo the way a small team would. Each agent has one job, writes its output down, and hands that output to the next agent. Nobody merges their own feature into the integration branch.

Read [`AGENTS.md`](../AGENTS.md) for how to run, test, and match the code style. Read your role file before starting:

- [`pm.md`](pm.md)
- [`tech-lead.md`](tech-lead.md)
- [`developer.md`](developer.md)
- [`qa.md`](qa.md)
- [`git-agent.md`](git-agent.md)

## Branches

| Branch | What it is |
| --- | --- |
| `dev` | **Integration branch.** Feature and fix pull requests target `dev`. This is the line the product currently grows on. |
| `main` | GitHub's default branch and the release line. `origin/HEAD` points here, so a fresh clone starts on `main`, which is behind `dev`. The git agent promotes `dev` → `main` only when the owner asks. |
| `feature/FB-###-slug` | One feature task. Cut from the latest `origin/dev`. |
| `fix/FB-###-slug` | One bug. Cut from the latest `origin/dev`. |
| `chore/board-FB-###` | A backlog edit that changes `company/BOARD.md` and no application code. |
| `developer_c`, `developer_A`, `developer-B` | Retired personal branches. `developer_c` is an ancestor of `dev` (pull request #5 merged it). Do not start work there. |

Why `dev` is the integration branch: pull request #5 merged `developer_c` into `dev`, `dev` contains every commit on `developer_c`, and `dev` is ahead of `main`. The previous standing rule said the same thing (milestone merges land on `dev`). That rule's other half — every agent pushes straight to `developer_c` — is retired, because it put parallel agents on one branch.

```mermaid
flowchart TD
  sug[suggested row on BOARD.md]
  back[GitHub issue: backlog]
  ready[Design comment and task split: ready]
  qa[PR open against dev: in-qa]
  fix[Bug filed: changes-requested]
  ok[QA approval comment: approved]
  merged[Merge commit on dev: merged]
  sync[Other agents merge origin/dev into open feature branches]

  sug -->|PM accepts and opens the issue| back
  back -->|Tech lead| ready
  ready -->|Developer branch feature/FB-###| qa
  qa -->|A criterion fails| fix
  fix -->|Developer pushes the fix on the same branch| qa
  qa -->|Every criterion passes| ok
  ok -->|Git agent| merged
  merged --> sync
```

## Ticket ids and statuses

The PM assigns the next free `FB-###` id. `FB-101` through `FB-105` are reserved by the seeded suggestions on the board. The next id is `FB-106`.

A tech lead may split a ticket into child tasks `FB-101-1`, `FB-101-2`. Each child gets its own branch, `feature/FB-101-1-short-slug`, and its own issue. The parent stays open until every child is `merged`.

SRS ids (`FR-…`, `NFR-…`) are requirements in `README.md`. Cite them in the ticket. Do not use them as branch names.

| Status | Who sets it | Meaning |
| --- | --- | --- |
| `suggested` | The person who seeded the idea | On `BOARD.md` only. Not an issue yet. Nobody builds it. |
| `backlog` | PM | Issue is open, acceptance criteria are testable, tech lead has not designed it. |
| `design` | Tech lead | Design is in progress. Developers wait. |
| `ready` | Tech lead | Design and task split are on the issue. A developer may start. |
| `in-progress` | Developer | `feature/` or `fix/` branch exists. |
| `in-qa` | Developer | Pull request is open against `dev` and ready to test. |
| `changes-requested` | QA | At least one acceptance criterion failed. A bug issue points at the failure. |
| `approved` | QA | Every acceptance criterion passed. Waiting for the git agent. |
| `merged` | Git agent | The pull request is on `dev`. |

One `role:*` label marks whose turn it is. Remove the previous role label when you add the next one.

## How agents communicate

GitHub issues on `aroshwijesinghe/floodblast` are the system of record. Comments are the handoff. Labels are the status.

[`company/BOARD.md`](BOARD.md) is the mirror the owner can read without opening GitHub. The PM owns the wording. The developer may change only the status cell of their ticket, on the feature branch. QA does not edit the file. The git agent sets the row to `merged` when the pull request lands. If the board and the labels disagree, trust the labels; the PM fixes the board.

Issue forms:

- Feature and task: `.github/ISSUE_TEMPLATE/feature_ticket.yml`
- Bug: `.github/ISSUE_TEMPLATE/bug_report.yml`
- Pull request body: `.github/PULL_REQUEST_TEMPLATE.md`

Use `Refs #123` in the pull request body. Do not write `Closes #123` or `Fixes #123`. GitHub only auto-closes issues when a pull request merges into the default branch, which is `main`, not `dev`. The git agent closes the issue by hand after the merge to `dev`, and says the commit SHA.

### Labels to create once

GitHub will reject a template label that does not exist yet, so the issue forms do not set labels themselves. The git agent creates this set once (commands are in [`git-agent.md`](git-agent.md)). Until those labels exist, write the status and role in the handoff comment and add the labels as soon as they do.

| Kind | Labels |
| --- | --- |
| Type | `type:feature`, `type:bug`, `type:task` |
| Status | `status:backlog`, `status:design`, `status:ready`, `status:in-progress`, `status:in-qa`, `status:changes-requested`, `status:approved`, `status:merged` |
| Whose turn | `role:pm`, `role:tech-lead`, `role:developer`, `role:qa`, `role:git-agent` |
| Area | `area:mobile`, `area:server`, `area:web`, `area:ai`, `area:shared`, `area:infra` |

`suggested` is a board status only. It has no label, because a suggestion is not an issue.

### Handoff comment

Every handoff is a comment on the issue (and on the pull request once one exists):

```markdown
## Handoff → <next role>
Ticket: FB-###
Status: <new status>
Branch: feature/FB-###-slug
Pull request: <url or none>

What I did:
- …

What you have:
- …

Blocked on:
- none
```

## Who does what, in order

1. **PM** confirms the owner wants the work, then opens a feature issue with acceptance criteria a tester can check without reading the implementation. Status `backlog`, turn `role:tech-lead`. Updates the board row on a `chore/board-FB-###` pull request.
2. **Tech lead** comments the design: files to change, API or data shape, how it fits the existing module, task split, and the test plan. Moves the ticket to `ready` and the turn to `role:developer`. Does not start coding the feature.
3. **Developer** fetches `origin/dev`, branches, implements only that task, runs the area checks from `AGENTS.md`, opens a pull request into `dev`, and moves the ticket to `in-qa` with turn `role:qa`.
4. **QA** runs those checks again and walks every acceptance criterion on the running surface the ticket names (Vite demo, Nest, AI, or Flutter). On a failure, QA opens a bug with the bug template and sets the parent to `changes-requested`, turn `role:developer`. On a full pass, QA comments the checklist and sets `approved`, turn `role:git-agent`. QA does not edit product code, tests, or config.
5. **Git agent** checks the approval comment, the target branch (`dev`), and the test notes. Merges with a merge commit. Comments the new `dev` SHA, sets the issue and the board row to `merged`, and tells everyone else to update.

```bash
git fetch origin
git merge origin/dev
```

Merge `origin/dev` into an open feature branch. Do not rebase a branch that has already been pushed. Rebase would require a force-push, which is forbidden.

### Board-only pull requests

A pull request that changes only `company/BOARD.md` does not go through QA. The PM or the tech lead opens it, the git agent merges it after the handoff comment. Product code, tests, workflows, and templates still need QA approval before merge. This company-setup change is a product-process change: the owner (or QA) approves it before the git agent merges it.

### Bugs found during QA

QA opens a new `FB-###` bug issue linked to the parent. When the failure blocks a parent acceptance criterion, the developer fixes it on the **same** feature branch and pushes. The parent goes `in-progress`, then `in-qa` again. QA retests the failed lines and any criterion the fix could disturb.

A bug that is outside the parent ticket stays `backlog` for the PM to schedule. The developer does not expand the feature branch to cover it.

### Conflicts

The developer merges `origin/dev` into the feature branch and resolves conflicts in code they own. The git agent may resolve a conflict that is purely `company/BOARD.md` (keep both ticket rows, keep the newer status for each id) or a generated lockfile churn they can regenerate with the package manager. Any conflict in `apps/`, `packages/`, `infrastructure/`, or `docs/` goes back to the developer with the files named. The git agent does not invent a resolution there.

### Release to `main`

When the owner asks for a release, the git agent opens a pull request from `dev` to `main`, lists the `FB-###` tickets in the range, and merges after the owner approves. Feature agents do not open that pull request.

## Definition of done

A ticket is done when all of these are true:

- The pull request is merged into `dev` with a merge commit.
- The issue is `status:merged`, and the closing comment names the commit on `dev`.
- QA's approval comment lists every acceptance criterion as passed.
- The board row says `merged` and names the branch.

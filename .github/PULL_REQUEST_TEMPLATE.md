## Ticket

- Id: FB-###
- Issue: Refs #
- Design comment: (link, or "board-only, no design")
- Base branch: `dev`

## Summary

What changed, and why. One short paragraph. Name the surface: Flutter, Vite demo, EOC shell, Nest, or the AI service.

## Acceptance criteria

Copy the issue criteria. Tick a line only if you exercised it.

- [ ] …

## Checks

Paste the command and the result. Delete the rows for areas this pull request does not touch.

- [ ] Server: `cd apps/server && npm test`
- [ ] Web demo: `cd apps/web-dashboard && node --test demo-api/relief.test.mjs`
- [ ] Web types: `cd apps/web-dashboard && npm run build`
- [ ] AI: `cd apps/ai-service && python -m pytest tests/test_classifier.py`
- [ ] Mobile: `cd apps/mobile && flutter analyze`

## Scope

- [ ] The diff stays inside the tech lead's file list.
- [ ] No `.env`, API key, or SMS credential is in the diff.
- [ ] New user-visible copy is in `apps/web-dashboard/src/i18n/si.json` and `ta.json`, or in all three `apps/mobile/l10n/app_*.arb` files.
- [ ] `company/BOARD.md` status cell for this ticket is `in-qa` (or this PR is board-only).

## Handoff → qa

Ready for QA at this SHA. For a board-only pull request, write "Handoff → git-agent" instead and say that QA is skipped.

## Screenshots or request/response

For a UI change, paste before and after. For an API change, paste one sample request and response. Delete this section when the change has no visible behavior.

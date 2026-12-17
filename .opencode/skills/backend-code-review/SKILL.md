---
name: backend-code-review
description: Review backend changes against this repo's actual conventions and known risk areas.
---

## What I do

Review backend diffs/files with emphasis on real repo conventions.

## Checklist

### Correctness / wiring
- [ ] New module is registered in `backend/src/routes/index.ts` (if intended to be API-available).
- [ ] Routes use `/api/v1` prefix only via `app.ts` (no hardcoded prefix in module).
- [ ] Response envelope is consistent (`{ data }` / `{ error: { code, message, details? } }`).
- [ ] Not-found/conflict/FK errors map to explicit HTTP codes.

### Validation / data
- [ ] Zod schema validates inputs/params/query; update schema rejects empty payload where appropriate.
- [ ] Bilingual fields use `name_ar`/`name_en` where applicable.
- [ ] Service returns `null` for missing records; routes translate to 404.

### DB / migrations
- [ ] Schema changes include migration review; generated SQL checked for unsafe backfills.
- [ ] No assumption that table existence means runtime feature exists.
- [ ] `DATABASE_URL` / compose assumptions are not silently broken.

### Tests / gate
- [ ] Schema/service tests added or updated (Vitest).
- [ ] CI-parity passes: `npm ci` (if needed), `npm test -- --run`, `npx tsc --noEmit` in `backend/`.
- [ ] No claims of lint/husky/e2e gates that do not exist.

### Scope / honesty
- [ ] Empty placeholders not described as implemented.
- [ ] Docs updated when behavior/status changes.

## When to use me

Use when reviewing a PR/diff touching `backend/`, docs, or skills.

## Output format

- Findings (ordered by severity, with file refs)
- Open questions/assumptions
- What was verified (commands run/not run)

---
name: backend-pre-pr-check
description: Run the backend's real pre-PR quality gate and report gaps honestly before opening a PR.
---

## What I do

- Confirm the change scope and list touched files.
- Run the **actual** backend quality gate in `backend/` (matches CI):
  1. `npm ci` (when deps/lockfile changed or environment is fresh)
  2. `npm test -- --run`
  3. `npx tsc --noEmit`
- If DB schema/migrations changed, also run/check:
  - `npm run db:generate` (only when schema changed; review generated SQL)
  - `npm run db:migrate` against a local dev DB when safe/available
- Report pass/fail, what was not run, and any risk (unwired routes, migration backfill, env drift).

## When to use me

Use before opening or updating a backend PR, or when asked "is this ready for PR?".

## What I do NOT claim

- No ESLint/Prettier/husky/lint-staged gates are configured in this repo.
- No integration/e2e DB test lane exists in CI.
- Passing tests/typecheck does **not** prove a module is registered in `backend/src/routes/index.ts`.

## Expected commands (copy/paste)

```bash
cd backend
npm ci
npm test -- --run
npx tsc --noEmit
```

## Output checklist

- [ ] CI-parity commands run (or explicit reason not run)
- [ ] New/changed behavior has tests (schema/service as applicable)
- [ ] Route registration checked for new modules
- [ ] Migration reviewed if schema changed
- [ ] No secrets/.env committed

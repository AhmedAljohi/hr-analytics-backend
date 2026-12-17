---
name: backend-feature-slice
description: Add or complete a backend feature slice using the repo's existing Fastify/Zod/Drizzle module pattern.
---

## What I do

Guide implementation of a single backend slice in a way that matches the current codebase.

1. **Inspect reality first**
   - Read `AGENTS.md`, `docs/architecture.md`, and the target module.
   - Confirm whether the module is already registered in `backend/src/routes/index.ts` (unregistered = not API-available).
2. **Define contract**
   - Add/adjust Zod schema in `*.schema.ts` (input/params/query + types).
   - Keep API envelope `{ data }` / `{ error }`.
3. **Implement service**
   - Add DB logic in `*.service.ts` using Drizzle.
   - Return records / `null` for not-found; let routes map HTTP status.
4. **Implement routes**
   - Add Fastify plugin in `*.routes.ts`.
   - Validate input, map known DB errors (e.g. 23505/23503) to explicit codes.
5. **Wire it**
   - Register in `backend/src/routes/index.ts` (only place). Respect `/api/v1` owned by `app.ts`.
6. **Test**
   - Add/extend `*.schema.test.ts` and `*.service.test.ts` (Vitest, mock DB).
7. **Verify**
   - Run backend pre-PR checks (`backend-pre-pr-check` skill).

## When to use me

Use when creating/completing a module like job-titles/users/auth (when real implementation is requested) or wiring an existing dormant module.

## Guardrails

- Do not treat empty files as implemented.
- Do not hardcode `/api/v1` inside module routes.
- Do not invent auth/RBAC/analytics behavior.
- For bilingual master data, follow `name_ar`/`name_en` pattern (see ADR 0002).
- If touching schema, follow migration workflow in `backend/database/README.md`.

## Expected commands

```bash
cd backend
npm test -- --run
npx tsc --noEmit
# if schema changed:
npm run db:generate
npm run db:migrate
```

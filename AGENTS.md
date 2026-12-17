# AGENTS.md

Guidance for coding agents working in this repository. This file describes the **current** codebase; do not treat placeholders or empty files as implemented features.

## Commands (backend)

Run from `backend/` (requires Node/npm; see `backend/package.json`).

- Install: `npm ci`
- Dev server: `npm run dev` (Fastify via `tsx watch src/server.ts`)
- Tests: `npm test` (`vitest run`)
- Tests (watch): `npm run test:watch`
- Typecheck (CI parity): `npx tsc --noEmit`
- DB generate migration: `npm run db:generate` (drizzle-kit)
- DB apply migrations: `npm run db:migrate` (drizzle-kit)
- DB studio: `npm run db:studio`

CI (`.github/workflows/ci.yml`, job name **Backend (test + typecheck)**) runs: `npm ci`, `npm test -- --run`, `npx tsc --noEmit` in `backend/`.

## Directory map (actual)

- `backend/src/app.ts` — Fastify app, CORS, global error handler, `/health`, registers API routes under `/api/v1`.
- `backend/src/server.ts` — loads env, checks DB connection, starts server.
- `backend/src/routes/index.ts` — central route registration (only place modules should be mounted).
- `backend/src/db/` — `index.ts` (pg Pool + Drizzle), `schema/` table definitions. (`db/schema.ts` is currently empty.)
- `backend/src/modules/<module>/` — feature modules (see pattern below).
- `backend/src/agents/` — placeholder files only (no runtime agent implementation).
- `backend/database/migrations/` — SQL migrations (Drizzle-generated + manual adjustments).
- `backend/docker-compose.yml` — local Postgres for backend dev. **Root `docker-compose.yml` is empty.**
- `docs/` — architecture and decisions (this work).

## Module pattern

Follow the existing `departments` module shape:

- `*.schema.ts` — Zod schemas/types for request validation.
- `*.service.ts` — DB/business logic using Drizzle (`db` from `src/db/index.ts`).
- `*.routes.ts` — Fastify route plugin; validates input, calls service, maps errors to HTTP responses.
- `*.schema.test.ts` / `*.service.test.ts` — Vitest tests (service tests mock the DB layer).

Conventions observed:
- Validation: Zod (`safeParse` in routes or `parse` with ZodError handling). Return 400 `VALIDATION_ERROR` with details.
- DB errors mapped explicitly where relevant (e.g. Postgres `23505` unique conflict -> 409 domain code).
- Services return plain records / `null` for not-found; routes decide 404/200/201.

## Route registration rule

- Mount feature routes **only** via `backend/src/routes/index.ts` using `app.register(moduleRoutes, { prefix: "/..." })`.
- `app.ts` owns the `/api/v1` prefix; modules must not hardcode `/api/v1`.
- A module is not considered API-available until registered in `routes/index.ts`. (Example: `employees` has routes/service/schema/tests but is **not registered**.)

## API response envelope

Use the existing envelope consistently:

- Success: `{ "data": ... }` (and optionally `message`, `meta` for paginated lists).
- Error: `{ "error": { "code": "STRING_CODE", "message": "Human message", "details"?: ... } }`

Common codes in use: `VALIDATION_ERROR`, `*_NOT_FOUND`, `*_ALREADY_EXISTS`, `INVALID_REFERENCE`, `INTERNAL_SERVER_ERROR`.

## Database ownership

- Source of truth for DB schema: `backend/src/db/schema/*.ts` + SQL migrations in `backend/database/migrations/`.
- Drizzle config: `backend/drizzle.config.ts` (schema glob `./src/db/schema/**/*.ts`, output `./database/migrations`).
- Prefer migrations for schema changes; do not hand-edit generated migration history without understanding impact.
- Tables exist for users/roles/permissions/user_roles/role_permissions/employees/departments/job_titles; **tables != runtime feature** (most have no API/service implementation).

## Testing convention

- Framework: Vitest (`vitest run`).
- Place tests next to modules as `*.test.ts`.
- Service tests mock `../../db/index.js` with `vi.hoisted`/`vi.mock` and assert query-builder calls; they do not require a real database.
- Schema tests validate Zod behavior (accept/reject cases).
- No integration/e2e test harness is configured.

## Important: empty files are not implementation

Many files are intentionally empty placeholders (e.g. auth/users/analytics/job-titles modules, agent files, root `docker-compose.yml`, `backend/src/db/schema.ts`). Do not document or depend on them as working features. Confirm behavior in code/routes before claiming support.

# Architecture

## Purpose

This document describes the **actual** backend architecture and implementation status of this repository. It is intentionally conservative: placeholders/empty files are not treated as features.

## System shape (current)

- **Runtime:** Node.js + TypeScript (ESM)
- **HTTP framework:** Fastify 5
- **Validation:** Zod
- **DB:** PostgreSQL (pg Pool) + Drizzle ORM
- **Tests:** Vitest (unit-style, DB mocked in service tests)
- **API style:** JSON REST under `/api/v1`, `{ data }` / `{ error }` envelope

No frontend, no worker, no auth middleware, no agent runtime, and no analytics endpoints are implemented in this repo state.

## Actual request flow (implemented)

1. **Process entry** — `backend/src/server.ts`
   - loads env (`dotenv/config`)
   - builds app (`buildApp()`)
   - checks DB connectivity (`SELECT 1` via `checkDatabaseConnection()`)
   - listens on `PORT` (default 3000)

2. **App composition** — `backend/src/app.ts`
   - creates Fastify instance with logger
   - registers CORS (`origin: true`)
   - sets global error handler:
     - Zod errors / Fastify validation errors -> `400 VALIDATION_ERROR` with details
     - unknown errors -> `500 INTERNAL_SERVER_ERROR`
   - exposes `GET /health` (no DB call)
   - registers API routes with prefix `/api/v1`

3. **Route registration** — `backend/src/routes/index.ts`
   - mounts only `departmentRoutes` at `/departments`
   - **employees module is not mounted here** (therefore not reachable via API)

4. **Module layer** (departments pattern)
   - **Route** (`department.routes.ts`): parses/validates input (Zod), calls service, maps domain/DB errors to HTTP envelope.
   - **Schema** (`department.schema.ts`): Zod contracts + inferred TS types.
   - **Service** (`department.service.ts`): Drizzle queries against `db`.
   - **DB** (`db/index.ts` + `db/schema/*.ts`): pg Pool + Drizzle table definitions.

### Departments (real, mounted)

- Endpoints: `GET/POST /api/v1/departments`, `GET/PATCH/DELETE /api/v1/departments/:id`
- Data contract: bilingual names (`name_ar`, `name_en`), optional `description`
- Error mapping: validation -> 400; unique violation (`23505`) -> 409 `DEPARTMENT_ALREADY_EXISTS`; not found -> 404
- Response: `{ data: ... }` (delete also includes `message`)

### Employees (implemented in code, NOT mounted)

- Files exist: `employee.routes.ts`, `employee.schema.ts`, `employee.service.ts`, tests.
- Route plugin defines handlers under `/employees` *if registered*, but `routes/index.ts` does not register it.
- Service supports list (pagination/filter/search), getById, create, update, delete.
- Routes map some DB errors (`23505` conflict, `23503` FK invalid reference).
- Status: **dormant/unwired**. Do not document as available API behavior.

## Data model (schema/migrations present)

Defined in Drizzle schema / migrations:
- `departments` (bilingual names)
- `job_titles` (bilingual names)
- `users`, `roles`, `permissions`, `user_roles`, `role_permissions` (RBAC tables)
- `employees` (FKs to users/departments/job_titles)

Important: table/migration presence does **not** imply runtime feature support. Only departments has an end-to-end mounted API slice.

## Intended boundaries (not implemented)

These are expected domain boundaries based on folder/schema presence, but they are **not implemented** in runtime code:

- **Auth/RBAC runtime**: no login/session/token flow, no password handling, no permission enforcement middleware. Auth/user/role/permission modules are empty placeholders.
- **Users management API**: placeholder only.
- **Job titles API**: placeholder only.
- **Analytics**: module files empty; no endpoints/queries.
- **AI Agent**: `backend/src/agents/*` files empty; no tool wiring, no prompts/runtime.
- **Attendance**: no schema, no routes, no service.
- **Frontend**: not present.

## Cross-cutting decisions / constraints

- **API envelope** is consistent: `{ data }` for success, `{ error: { code, message, details? } }` for failures.
- **Central route registration** is required (`routes/index.ts`); unregistered modules are dead to the API.
- **Bilingual naming** uses `name_ar`/`name_en` (decision captured in migration 0008 and ADR).
- **Testing** uses Vitest with mocked DB for service tests; no real DB integration tests in CI.
- **Quality gate (current CI)**: `npm ci`, `npm test -- --run`, `npx tsc --noEmit` (`Backend (test + typecheck)`).
- **Local DB config drift risk**: root `docker-compose.yml` is empty; backend compose provisions `hr_user`, while `.env.example` shows `postgres` user.

## Known gaps / risks

- Employees feature appears complete-ish but is not wired (easy to miss in reviews).
- `backend/src/db/schema.ts` is empty; schema is split across `schema/*.ts` only.
- Some modules contain empty placeholder files that can be mistaken for implemented features.
- No authz/authn; all mounted endpoints are public.
- No migration/seed automation beyond drizzle commands; migration 0008 contains a data-specific backfill.

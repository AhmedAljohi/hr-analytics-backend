# HR Analytics Workspace

Backend-first workspace for an HR analytics system. The repository currently contains a small Fastify + TypeScript API with a **partially implemented** domain model.

## Current status (honest)

Implemented (API-available):
- `GET /health`
- Departments CRUD under `/api/v1/departments` (bilingual `name_ar`/`name_en`)

Present but **not** API-available:
- Employees module (`backend/src/modules/employees`) has schema/service/routes/tests but is **not registered** in `backend/src/routes/index.ts`.

Not implemented (placeholders/empty or schema-only):
- Job titles, users, auth/RBAC runtime, analytics endpoints, AI agent runtime
- Attendance (no schema, no module)
- Root `docker-compose.yml` is empty (use `backend/docker-compose.yml`)

## Repo layout

- `backend/` — Fastify API, Drizzle schema/migrations, tests
- `docs/` — architecture, ADRs, conventions
- `.opencode/skills/` — local agent workflow skills

See [`AGENTS.md`](./AGENTS.md) for agent-facing repo rules and [`docs/architecture.md`](./docs/architecture.md) for details.

## Prerequisites

- Node.js (CI uses Node 22)
- Docker (for local Postgres via backend compose)

## Quick start (backend)

1. Start Postgres:
   ```bash
   docker compose -f backend/docker-compose.yml up -d
   ```
2. Configure env:
   ```bash
   cd backend
   cp .env.example .env
   ```
   The backend compose creates `hr_user/hr_password/hr_analytics` on `localhost:5432`. Ensure `DATABASE_URL` in `backend/.env` matches (see note below).
3. Install and run:
   ```bash
   npm ci
   npm run db:migrate
   npm run dev
   ```
4. Verify:
   - `GET http://localhost:3000/health`
   - `GET http://localhost:3000/api/v1/departments`

## Environment note

`backend/.env.example` currently uses `postgres` as the DB user, but `backend/docker-compose.yml` provisions `hr_user`. Align `DATABASE_URL` with the compose credentials before running migrations/server. Do not assume the example is correct.

## Backend commands

From `backend/`:

```bash
npm ci
npm run dev
npm test
npm run test:watch
npx tsc --noEmit
npm run db:generate
npm run db:migrate
npm run db:studio
```

## API conventions

- Success envelope: `{ "data": ... }` (plus optional `message`/`meta`)
- Error envelope: `{ "error": { "code", "message", "details"? } }`
- API base prefix: `/api/v1` (registered in `backend/src/app.ts`)

## Contributing / quality gate

Before PR, match CI (`Backend (test + typecheck)`): `npm ci`, `npm test -- --run`, `npx tsc --noEmit` (run in `backend/`). See `.opencode/skills/backend-pre-pr-check/SKILL.md`.

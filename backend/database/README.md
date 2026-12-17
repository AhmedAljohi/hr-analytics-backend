# Database (backend)

This folder contains SQL migrations for the HR Analytics backend. The backend uses **PostgreSQL** + **Drizzle ORM**.

## Source of truth

- Schema definitions (code): `backend/src/db/schema/*.ts`
- Drizzle config: `backend/drizzle.config.ts`
  - schema glob: `./src/db/schema/**/*.ts`
  - migrations output: `./database/migrations`
- Migrations (SQL): `backend/database/migrations/`

`backend/src/db/schema.ts` is currently empty; table schemas live in `backend/src/db/schema/`.

## Local database

Use the backend compose file (the root `docker-compose.yml` is empty):

```bash
docker compose -f backend/docker-compose.yml up -d
```

Provisioned by `backend/docker-compose.yml`:
- user: `hr_user`
- password: `hr_password`
- database: `hr_analytics`
- port: `5432`

Connection string format (place in `backend/.env` as `DATABASE_URL`):

```text
postgresql://hr_user:hr_password@localhost:5432/hr_analytics
```

> Note: `backend/.env.example` currently shows `postgres` as the user; that conflicts with the compose config above. Use the value that matches your running Postgres.

## Migration workflow

Run from `backend/`:

```bash
npm run db:generate   # generate SQL migration from Drizzle schema changes
npm run db:migrate    # apply migrations
npm run db:studio     # inspect DB via Drizzle Studio
```

Typical flow for a schema change:
1. Update/add `src/db/schema/*.ts`.
2. Run `npm run db:generate` and review the generated SQL in `database/migrations/`.
3. Apply locally with `npm run db:migrate`.
4. Run tests/typecheck (`npm test -- --run`, `npx tsc --noEmit`).

## Migration notes / current state

- `0000`-`0007` create core tables (departments, job_titles, users, roles, permissions, join tables, employees).
- `0008_greedy_praxagora.sql` performs the bilingual naming migration for `departments` and `job_titles` (`name` -> `name_en` + `name_ar`, unique constraints). It includes a data backfill for the `Engineering` department name_ar; review before applying to non-empty environments.
- Presence of a table/migration does **not** mean a runtime API exists (e.g., users/roles/permissions tables exist but auth/RBAC runtime is not implemented).

## Safety

- Do not run migrations against unknown environments.
- Review generated SQL before commit/apply, especially renames/data backfills.
- Avoid claiming feature support based on table existence alone.

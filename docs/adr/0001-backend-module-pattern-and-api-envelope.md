# ADR 0001: Backend module pattern and API envelope

- Status: Accepted (for current backend scope)
- Date: 2026-12-16
- Owners: Backend maintainers

## Context

The backend is a small Fastify/TypeScript service with Drizzle and Zod. We need a consistent structure for adding features (departments is the first implemented slice) while keeping behavior predictable for API clients and tests.

## Decision

Adopt a per-domain module pattern under `backend/src/modules/<module>/`:

- `*.schema.ts` — Zod schemas and inferred types (request/params/query contracts).
- `*.service.ts` — data access/business logic using Drizzle (`db`).
- `*.routes.ts` — Fastify plugin that validates input, calls service, maps errors to HTTP.
- `*.test.ts` — Vitest tests adjacent to module (schema/service).

Adopt a consistent JSON envelope:

- Success: `{ "data": ... }` (optional `message`, `meta`).
- Error: `{ "error": { "code": string, "message": string, "details"?: unknown } }`.

Route registration is centralized in `backend/src/routes/index.ts`; `app.ts` owns `/api/v1`. Modules are not API-available until mounted in `routes/index.ts`.

## Alternatives considered

- **Controller/service/repository classes** — more abstraction than needed for current size.
- **Ad-hoc per-module response shapes** — simpler locally but inconsistent for clients and error handling.
- **Auto-register routes by filesystem** — convenient but hides wiring and makes dormant modules ambiguous.

## Consequences

### Positive
- Clear, repeatable slice structure (visible in `departments`).
- Predictable client/error handling.
- Easy unit testing of schemas/services without HTTP/DB.

### Negative / Tradeoffs
- Some duplication in route error mapping (acceptable at current scale).
- Manual registration means a module can exist but remain unwired (see employees); this must be documented and checked.

## Implementation / Follow-up

- [ ] When adding a module, register it in `src/routes/index.ts` and add tests.
- [ ] Consider shared helpers for error mapping when a second module is mounted.
- [ ] Keep this ADR aligned with real code (departments is the reference).

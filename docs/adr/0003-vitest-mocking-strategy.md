# ADR 0003: Vitest service-test mocking strategy

- Status: Accepted (current practice)
- Date: 2026-12-16
- Owners: Backend maintainers

## Context

The backend needs fast, deterministic tests that run in CI without provisioning a real Postgres database. The main logic currently worth testing is Zod validation and service behavior/error mapping boundaries.

## Decision

Use **Vitest** with unit-style tests colocated in modules.

For service tests:
- Mock `../../db/index.js` with `vi.mock(...)`.
- Use `vi.hoisted(...)` to define mock functions referenced by the mock factory.
- Build a small fake Drizzle query chain (select/from/where/orderBy/limit/insert/values/returning/update/set/delete) that matches the service's usage.
- Assert both returned values and key query-builder interactions (e.g., filters, `updatedAt` set, pagination offset).

For schema tests:
- Use `safeParse` to assert accepted/rejected inputs and required fields.

CI runs `npm test -- --run` and `npx tsc --noEmit` in `backend/`.

## Alternatives considered

- **Real DB integration tests (Testcontainers/local Postgres in CI)** — higher confidence for SQL/migrations but more setup/slow; not currently configured.
- **Mocking Drizzle at a higher abstraction** — less coupling to chain shape, but current services are small and direct.
- **Snapshot-only tests** — low signal for query behavior.

## Consequences

### Positive
- Fast, no external DB dependency.
- Deterministic CI signal.
- Encourages explicit schema contracts.

### Negative / Tradeoffs
- Mocks mirror Drizzle call shape; refactors may require test updates.
- Limited confidence in actual SQL/migration behavior and Postgres constraints.
- No HTTP route integration tests currently.

## Implementation / Follow-up

- [ ] Add route-level tests (Fastify inject) when modules grow.
- [ ] Consider a real-DB integration test lane before production-critical migrations/features.
- [ ] Keep service mocks minimal and aligned with real query patterns.

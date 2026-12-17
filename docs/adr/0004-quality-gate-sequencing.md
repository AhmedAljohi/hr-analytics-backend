# ADR 0004: Quality-gate sequencing and branch protection

- Status: Accepted (CI gate) / Proposed (local pre-PR sequencing discipline)
- Date: 2026-12-16
- Owners: Backend maintainers

## Context

The repo needs a minimum reliable signal before merging backend changes. CI is already configured, and branch protection expects the CI job name.

## Decision

Use the GitHub Actions workflow `.github/workflows/ci.yml` as the required quality gate:

- Workflow: `CI`
- Job: `Backend (test + typecheck)` (required by branch protection)
- Sequence in CI: checkout -> setup Node 22 -> `npm ci` -> `npm test -- --run` -> `npx tsc --noEmit` (working dir `backend/`)

Local/agent pre-PR sequencing should mirror CI (same commands, same order) and additionally require reviewing schema/migration impacts when DB files change. This sequencing is documented as a skill/convention, not enforced by repo tooling (no husky/pre-commit hook is configured).

## Alternatives considered

- **Lint/format gates (ESLint/Prettier)** — useful but not configured in repo; claiming them would be inaccurate.
- **Pre-commit hooks (husky/lint-staged)** — not present; may be added later.
- **Integration/e2e gates** — not configured.

## Consequences

### Positive
- Clear, reproducible minimum gate.
- Branch protection name matches actual workflow job.

### Negative / Tradeoffs
- No lint/format/security/migration smoke gate yet.
- Typecheck/tests can pass while a module is unwired or docs drift (process/skill mitigates partially).
- Local enforcement is convention-based until tooling is added.

## Implementation / Follow-up

- [ ] Keep workflow job name stable or update branch protection in lockstep.
- [ ] Add lint/format only when configs and scripts exist.
- [ ] Consider adding migration smoke/integration checks for DB-heavy changes.

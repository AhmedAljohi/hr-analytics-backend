# ADR 0002: Bilingual naming for master data (Arabic/English)

- Status: Accepted
- Date: 2026-12-16
- Owners: Backend maintainers

## Context

The system targets HR data in a bilingual context. Early schema used a single `name` column for departments/job titles (`0000`/`0001`). Product/domain needs require both Arabic and English names.

## Decision

Use explicit bilingual columns for master-data entities that need localized names:

- `name_ar` (required, unique)
- `name_en` (required, unique)

Migration `0008_greedy_praxagora.sql` implements this for `departments` and `job_titles` by renaming `name` -> `name_en`, adding `name_ar`, backfilling a known department value (`Engineering` -> `الهندسة`), then enforcing NOT NULL + unique constraints.

API/schema contracts use `name_ar` and `name_en` (see departments schema/service/routes).

## Alternatives considered

- **Single `name` field** — insufficient for bilingual UX/reporting.
- **Translations table (`entity`, `locale`, `value`)** — flexible but heavier for current scope and simple master data.
- **Nullable localized columns** — weaker data quality; current decision requires both.

## Consequences

### Positive
- Explicit, type-safe API/DB contract.
- Simple querying and validation.

### Negative / Tradeoffs
- Adding locales requires schema changes.
- Migration 0008 includes a data-specific backfill for one known department; future environments/data may need manual/expanded backfill before applying NOT NULL.
- Job titles migration adds required `name_ar` without backfill; applying on non-empty `job_titles` data will fail unless handled.

## Implementation / Follow-up

- [ ] Apply the same pattern to other master-data entities only when needed.
- [ ] Before running 0008 on real data, verify/backfill all existing rows.
- [ ] Keep API validation requiring both names unless product decides otherwise.

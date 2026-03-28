# Task 15 — Variant comparison API

**Phase:** 9
**Status:** pending
**Blocked by:** #7
**Blocks:** #26, #32

## Description

GET /api/compare?base_id={resume_id}&variant_id={variant_id}. Compute diff between base resume and variant: changed bullets, added/removed experiences, keyword coverage delta. Return structured diff for frontend side-by-side rendering.

## Tests

- Diff computation for changed bullets
- Added/removed experiences
- Keyword coverage delta
- Identical content case

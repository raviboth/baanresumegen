# Task 04 — CRUD API: Experiences

**Phase:** 3a
**Status:** pending
**Blocked by:** #3
**Blocks:** #12, #20, #23

## Description

GET/POST/PUT/DELETE /api/experiences — scoped to active profile via app_settings.active_profile_id. Support filtering by tags, section_type, full-text search. JSON bullets and tags fields. Fields: company, title, start_date (nullable), end_date (nullable), status (e.g., "Graduated", "In Progress" — rendered instead of dates when dates are null), gpa (nullable — for education entries, e.g., "3.8", "magna cum laude"), bullets, tags, section_type. Bulk import/export endpoint (JSON/CSV). All created entries get the active profile_id.

## Tests

- CRUD operations
- Filter by tags/section_type/search
- Dateless education entries with status field
- Bulk import/export round-trip

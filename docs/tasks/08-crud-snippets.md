# Task 08 — CRUD API: Snippets & Categories

**Phase:** 3e
**Status:** pending
**Blocked by:** #3
**Blocks:** #14, #24, #30, #23

## Description

GET/POST/PUT/DELETE /api/snippet-categories — scoped to active profile. GET/POST/PUT/DELETE /api/snippets — scoped to active profile. Filtered query: GET /api/snippets?category_id=1&tags=system-design,frontend. Handle linked_experience_ids, linked_skill_ids as optional JSON arrays. Soft referential integrity on linked IDs. All created entries get the active profile_id.

## Tests

- CRUD for both resources
- Filtered query by category_id and tags
- Linked ID handling

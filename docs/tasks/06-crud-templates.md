# Task 06 — CRUD API: Templates

**Phase:** 3c
**Status:** pending
**Blocked by:** #3
**Blocks:** #10, #22, #28

## Description

GET/POST/PUT/DELETE /api/templates — scoped to active profile via app_settings.active_profile_id. Store HTML content (html_content) and CSS content (css_content) as separate fields. Include name and description fields. All created entries get the active profile_id.

## Tests

- CRUD operations
- Verify html_content and css_content stored/returned separately

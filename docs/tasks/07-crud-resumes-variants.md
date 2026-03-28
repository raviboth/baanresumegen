# Task 07 — CRUD API: Targeted Resumes & Variants

**Phase:** 3d
**Status:** pending
**Blocked by:** #3
**Blocks:** #10, #12, #15, #19, #25, #30

## Description

GET/POST/PUT/DELETE /api/resumes — scoped to active profile. GET/POST/PUT/DELETE /api/resumes/{id}/variants. Handle JSON fields: header_info (name, email, phone, links, citizenship_status, location, languages, custom_header_text), selected_experience_ids, selected_skill_ids, section_order, overrides (including summary override), keyword_analysis. New TEXT field: summary (nullable). Include template_id (INTEGER FK, references templates) and export_folder_name (TEXT, defaults to resume name). Pre-fill header_info from active profile on create (compose structured fields). Soft referential integrity — skip deleted experience/skill IDs gracefully. All created resumes get the active profile_id.

## Tests

- CRUD for resumes and nested variants
- header_info pre-fill from active profile
- Profile scoping (resumes only visible for active profile)
- Summary field persistence
- Graceful skip of deleted IDs

# Task 09 — CRUD API: Profiles & Settings

**Phase:** 3f
**Status:** pending
**Blocked by:** #3
**Blocks:** #13, #27, #29, #10, #11

## Description

GET/POST/PUT/DELETE /api/profiles — full CRUD for multi-profile support. Fields: first_name, last_name, email, phone, links, citizenship_status (dropdown: US Citizen, US Permanent Resident, Green Card Holder, EAD/OPT, H-1B, Require Sponsorship, etc.), location_city, location_state, languages (JSON array of {language, fluency}), custom_header_text. POST /api/profiles/{id}/duplicate — deep-copy a profile and all its data (experiences, skills, templates, snippet categories, snippets, targeted resumes). GET/PUT /api/settings — single-resource app settings (id=1). Settings includes: active_profile_id, export_root_path, auto_export_on_compile, name_format, default_template_id, claude_api_key (encrypted), theme. Switching profiles updates active_profile_id in settings.

## Tests

- Full CRUD for profiles
- Profile duplication deep-copies all related data
- Switching active profile via settings
- GET/PUT for settings
- Verify defaults (first profile created as active)
- Languages JSON handling
- Deleting active profile switches to another profile (or errors if last)

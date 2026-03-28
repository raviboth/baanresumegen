# Task 11 — PDF export & versioning system

**Phase:** 5
**Status:** pending
**Blocked by:** #10, #9
**Blocks:** #19, #32

## Description

POST /api/export/{resume_id}, POST /api/export/{resume_id}/variants/{variant_id}, POST /api/export/all. Pipeline: compile, SHA256 hash, compare last_export_hash. If changed: save latest as "LastName, FirstName.pdf" at folder root, save versioned copy to versions/YYYY-MM-DD_HHMMSS_Title.pdf, update last_export_hash. Variant exports: "LastName, FirstName - VariantName.pdf". Configurable export_root_path. Auto-export toggle integration. Support name_format setting (last_first vs first_last).

## Tests

- SHA256 hash dedup (same content skips new version)
- Correct folder structure creation
- Filename conventions
- Variant naming
- Versioned filename format
- Auto-export toggle
- name_format setting
- Batch export all

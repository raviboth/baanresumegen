# Task 02 — Database schema & migrations

**Phase:** 2
**Status:** pending
**Blocked by:** #1
**Blocks:** #3

## Description

Create SQLite database with all 9 tables from the design doc: profiles (multi-row, includes citizenship_status, location_city, location_state, languages JSON, custom_header_text), experiences (includes profile_id FK, status field for dateless entries), skills (profile_id FK), templates (profile_id FK, html_content + css_content), targeted_resumes (profile_id FK, includes summary field), variants, snippet_categories (profile_id FK), snippets (profile_id FK), app_settings (includes active_profile_id FK, default_template_id FK). All data tables have profile_id FK referencing profiles. Include JSON columns, timestamps, foreign keys. Seed with default app_settings row (id=1) and a default profile (id=1, active). Set up SQLAlchemy with FastAPI dependency injection for DB session management. Use Alembic or equivalent for migrations.

## Tests

- Verify all tables created with correct columns/types/FKs
- Verify seed rows exist

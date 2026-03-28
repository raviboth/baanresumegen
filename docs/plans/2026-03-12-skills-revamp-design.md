# Skills Revamp Design

## Summary

Replace the current flat skill-per-row model with a two-tier system: a global skill pool and profile-scoped skill categories. Categories have an internal name and a display title, and reference ordered skills from the pool.

## Data Model

### `skill_pool` table (global, no profile_id)
- `id` INTEGER PK
- `name` VARCHAR UNIQUE NOT NULL
- `created_at` DATETIME

Seeded with ~100+ common skills (SWE, design, marketing, office, data).

### `skill_categories` table (profile-scoped)
- `id` INTEGER PK
- `profile_id` INTEGER FK
- `name` VARCHAR NOT NULL (internal identifier, e.g. "languages_frameworks")
- `display_title` VARCHAR NOT NULL (resume display, e.g. "Languages & Frameworks")
- `skill_ids` JSON (ordered array of skill_pool IDs)
- `created_at` DATETIME
- `updated_at` DATETIME

### Resume Builder integration
`targeted_resume.selected_skill_ids` now references `skill_categories.id` values. The renderer resolves each category's display_title and skill names from the pool.

## API Endpoints

### Skill Pool
- `GET /api/skill-pool` — list all pool skills
- `POST /api/skill-pool` — add a new skill `{ name }`
- `DELETE /api/skill-pool/{id}` — remove skill from pool

### Skill Categories
- `GET /api/skill-categories` — list categories (profile-scoped)
- `POST /api/skill-categories` — create `{ name, display_title, skill_ids }`
- `PUT /api/skill-categories/{id}` — update
- `DELETE /api/skill-categories/{id}` — delete

## Frontend: Skills Page

### Top: Categories table
Columns: Display Title, Name, Skills (truncated preview), Count. Click row to edit, delete button per row.

### Category modal (create/edit)
- Name field (identifier)
- Display Title field
- Selected skills shown as removable, draggable chips
- Search input filtering the global pool
- Pool results as checkbox list

### Bottom: Skill Pool
All available skills as chips. "Add Skill" input to add new skills. X to delete from pool (with confirmation if used in categories).

## Renderer Changes

Load selected skill_category IDs from the resume. For each category, use `display_title` as the label and resolve skill names from the pool via `skill_ids`.

## Migration

1. Create `skill_pool` table
2. Seed ~100+ default skills
3. Migrate existing `skills` rows into `skill_pool` (dedupe by name)
4. Create `skill_categories` table
5. Group old skills by category into new skill_categories rows
6. Drop old `skills` table

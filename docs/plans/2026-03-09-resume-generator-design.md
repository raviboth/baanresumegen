# BaanResumeGen — Design Document

## Overview

A local multi-profile web application for generating targeted, PDF resumes from HTML/CSS templates. Multiple users can each maintain their own master list of work experiences, skills, and application Q&A snippets. They create targeted resumes for specific job titles, optimize variants for individual job postings using keyword analysis and AI-powered suggestions, and maintain a bank of reusable answer snippets for common application questions. Compiled PDFs are auto-exported to an organized folder structure with datetime-stamped version history.

## Tech Stack

- **Backend:** FastAPI (Python), SQLite, Jinja2 for HTML templating, WeasyPrint for PDF generation
- **Frontend:** React (Vite), Tailwind CSS, shadcn/ui
- **AI (optional):** Claude API for resume optimization
- **Theming:** Light/dark mode via CSS variables (Tailwind dark class strategy)

## Color Palette (WCAG 2.1 AA Compliant)

### Light mode
| Role | Color | Usage |
|------|-------|-------|
| Primary text | `#18181B` | Headings, body text |
| Muted text | `#737378` | Labels, placeholders, secondary text |
| Primary blue | `#3B82F6` | Buttons, active nav, links |
| Success green | `#15803D` | Tags, export status, diff additions |
| Warning orange | `#C2410C` | Tags, "changed" status |
| Error red | `#B91C1C` | Diff removals, missing keywords |
| Background | `#FFFFFF` | Page background |
| Surface | `#FAFAFA` | Cards, sidebar |
| Border | `#E4E4E7` | Dividers, card borders |

### Dark mode
| Role | Color | Usage |
|------|-------|-------|
| Primary text | `#FAFAFA` | Headings, body text |
| Muted text | `#8B8B94` | Labels, placeholders, secondary text |
| Primary blue | `#2563EB` | Buttons (with white text) |
| Background | `#0F0F12` | Page background |
| Surface | `#1A1A2E` | Cards, sidebar |
| Border | `#2A2A3E` | Dividers, card borders |

All text/background pairs meet WCAG 2.1 AA minimum contrast ratio (4.5:1 for normal text, 3:1 for large text).

## Architecture

Two-service local app:

- **FastAPI backend** — Data management, HTML→PDF compilation (WeasyPrint), keyword analysis, LLM optimization, PDF export & versioning, snippet relevance matching
- **React frontend** — UI for managing experiences, skills, snippets, assembling resumes, previewing PDFs, comparing variants

### System Diagram

```mermaid
graph TB
    subgraph Frontend["React Frontend (Vite)"]
        UI[UI Components<br/>shadcn/ui + Tailwind]
        Router[React Router<br/>9 Pages]
        Query[TanStack Query<br/>API Client]
        Theme[Theme Provider<br/>Light / Dark]
    end

    subgraph Backend["FastAPI Backend"]
        API[REST API<br/>CRUD + Actions]
        Jinja[Jinja2<br/>HTML Templating]
        WP[WeasyPrint<br/>HTML → PDF]
        KW[Keyword Analyzer]
        AI[AI Optimizer<br/>Claude API]
        SR[Snippet Relevance<br/>Engine]
        EX[Export & Versioning<br/>SHA256 Dedup]
    end

    subgraph Storage
        DB[(SQLite<br/>9 Tables)]
        FS[File System<br/>~/Resumes/]
    end

    subgraph External
        Claude[Claude API]
    end

    UI --> Router
    Router --> Query
    Query -->|HTTP| API

    API --> DB
    API --> Jinja
    Jinja --> WP
    WP --> EX
    EX --> FS
    EX --> DB

    API --> KW
    API --> SR
    API --> AI
    AI -->|optional| Claude
    KW --> DB
    SR --> DB
```

### Data Flow

```mermaid
flowchart LR
    subgraph Input
        EXP[Experiences]
        SKL[Skills]
        TPL[Templates]
        PRF[Profile]
    end

    subgraph Assembly
        TR[Targeted Resume<br/>select experiences +<br/>skills + template]
    end

    subgraph Rendering
        J2[Jinja2 renders<br/>HTML from template]
        PDF[WeasyPrint<br/>generates PDF]
    end

    subgraph Optimization
        JD[Job Description]
        KA[Keyword Analysis<br/>matched / missing]
        AIO[AI Suggestions<br/>bullet rewording]
        VAR[Save as Variant<br/>stores overrides]
    end

    subgraph Export
        HASH{SHA256<br/>changed?}
        LATEST[Latest PDF<br/>LastName, FirstName.pdf]
        VER[Versioned Copy<br/>YYYY-MM-DD_HHMMSS_Title.pdf]
    end

    EXP --> TR
    SKL --> TR
    TPL --> TR
    PRF --> TR

    TR --> J2 --> PDF

    JD --> KA --> AIO --> VAR
    VAR --> J2

    PDF --> HASH
    HASH -->|yes| LATEST
    HASH -->|yes| VER
    HASH -->|no| SKIP[Skip]
```

### Database Schema

```mermaid
erDiagram
    profiles {
        int id PK
        text first_name
        text last_name
        text email
        text phone
        json links
        text citizenship_status
        text location_city
        text location_state
        json languages
        text custom_header_text
        timestamp created_at
        timestamp updated_at
    }

    experiences {
        int id PK
        int profile_id FK
        text company
        text title
        text start_date
        text end_date
        text status
        text gpa
        json bullets
        json tags
        text section_type
        timestamp created_at
        timestamp updated_at
    }

    skills {
        int id PK
        int profile_id FK
        text name
        text category
    }

    templates {
        int id PK
        int profile_id FK
        text name
        text html_content
        text css_content
        text description
        timestamp created_at
        timestamp updated_at
    }

    targeted_resumes {
        int id PK
        int profile_id FK
        int template_id FK
        text name
        json header_info
        json selected_experience_ids
        json selected_skill_ids
        text summary
        json section_order
        text export_folder_name
        text last_export_hash
        timestamp created_at
        timestamp updated_at
    }

    variants {
        int id PK
        int targeted_resume_id FK
        text name
        text job_description
        json overrides
        json keyword_analysis
        text last_export_hash
        timestamp created_at
        timestamp updated_at
    }

    snippet_categories {
        int id PK
        int profile_id FK
        text name
        text description
        timestamp created_at
    }

    snippets {
        int id PK
        int profile_id FK
        int category_id FK
        text title
        text content
        json tags
        json linked_experience_ids
        json linked_skill_ids
        timestamp created_at
        timestamp updated_at
    }

    app_settings {
        int id PK
        int active_profile_id FK
        text export_root_path
        bool auto_export_on_compile
        text name_format
        int default_template_id FK
        text claude_api_key
        text theme
        timestamp updated_at
    }

    profiles ||--o{ experiences : "owns"
    profiles ||--o{ skills : "owns"
    profiles ||--o{ templates : "owns"
    profiles ||--o{ targeted_resumes : "owns"
    profiles ||--o{ snippet_categories : "owns"
    profiles ||--o{ snippets : "owns"
    profiles ||--o| app_settings : "active"
    templates ||--o{ targeted_resumes : "used by"
    targeted_resumes ||--o{ variants : "has"
    snippet_categories ||--o{ snippets : "contains"
    templates ||--o| app_settings : "default"
```

## Data Model

### profiles
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| first_name | TEXT | First name |
| last_name | TEXT | Last name |
| email | TEXT | Email address |
| phone | TEXT | Phone number |
| links | JSON | Array of {label, url} (LinkedIn, GitHub, portfolio, etc.) |
| citizenship_status | TEXT | US standard: "US Citizen", "US Permanent Resident", "Green Card Holder", "EAD/OPT", "H-1B", "Require Sponsorship", etc. (nullable) |
| location_city | TEXT | City (e.g., "Peterborough") |
| location_state | TEXT | State abbreviation (e.g., "NH") |
| languages | JSON | Array of {language, fluency} (e.g., [{"language": "English", "fluency": "Fluent"}, {"language": "Dutch", "fluency": "Fluent"}, {"language": "German", "fluency": "Proficient"}]) |
| custom_header_text | TEXT | Optional freeform text for the header line (e.g., "Planning to relocate to Austin, TX by June 2026") |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### experiences
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| profile_id | INTEGER FK | References profiles |
| company | TEXT | Company/school name |
| title | TEXT | Job title or degree |
| start_date | TEXT | Start date (nullable — omit for dateless entries like education) |
| end_date | TEXT | End date (nullable for current role or dateless entries) |
| status | TEXT | Alternative to dates (e.g., "Graduated", "In Progress", "Expected 2027"). Rendered instead of date range when dates are null |
| gpa | TEXT | GPA or honors (e.g., "3.8", "3.8/4.0", "magna cum laude"). Nullable — only relevant for education entries. Templates render it next to the degree or on the date line |
| bullets | JSON | Array of bullet point strings |
| tags | JSON | Array of skill/category tags |
| section_type | TEXT | work, education, project, certification, etc. |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### skills
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | |
| profile_id | INTEGER FK | References profiles |
| name | TEXT | Skill name |
| category | TEXT | language, framework, tool, soft skill, etc. |

### templates
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | |
| profile_id | INTEGER FK | References profiles |
| name | TEXT | Template name |
| html_content | TEXT | HTML template with Jinja2 placeholders |
| css_content | TEXT | CSS styles for the template |
| description | TEXT | |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### targeted_resumes
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | |
| profile_id | INTEGER FK | References profiles |
| name | TEXT | e.g. "Senior Backend Engineer" |
| template_id | INTEGER FK | References templates |
| header_info | JSON | name, email, phone, links, citizenship_status, location, languages, custom_header_text (pre-filled from active profile) |
| selected_experience_ids | JSON | Ordered array of experience IDs |
| selected_skill_ids | JSON | Array of skill IDs |
| summary | TEXT | Optional professional summary/objective text (null = section hidden) |
| section_order | JSON | Ordered array of section types (summary, work, education, project, certification, skills, etc.) |
| export_folder_name | TEXT | Folder name override (defaults to resume name) |
| last_export_hash | TEXT | SHA256 of last exported PDF for change detection |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### variants
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | |
| targeted_resume_id | INTEGER FK | References targeted_resumes |
| name | TEXT | e.g. "Google SRE posting" |
| job_description | TEXT | Full text of the job posting |
| overrides | JSON | Modified bullets, reordered sections, added/removed experiences, summary override |
| keyword_analysis | JSON | Matched/missing keywords |
| last_export_hash | TEXT | SHA256 of last exported PDF for change detection |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### snippet_categories
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | |
| profile_id | INTEGER FK | References profiles |
| name | TEXT | e.g., "Project Story", "Why This Company", "Leadership" |
| description | TEXT | Optional description of what this category covers |
| created_at | TIMESTAMP | |

### snippets
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | |
| profile_id | INTEGER FK | References profiles |
| category_id | INTEGER FK | References snippet_categories |
| title | TEXT | Short label, e.g., "Project X — System Design Angle" |
| content | TEXT | The full answer text |
| tags | JSON | Array of freeform strings: ["system-design", "distributed-systems"] |
| linked_experience_ids | JSON | Optional array of experience IDs this snippet draws from |
| linked_skill_ids | JSON | Optional array of skill IDs relevant to this snippet |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### app_settings
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Single row (id=1) |
| active_profile_id | INTEGER FK | References profiles — the currently selected profile |
| export_root_path | TEXT | Root export directory (default: ~/Resumes/) |
| auto_export_on_compile | BOOLEAN | Auto-export PDF when compiling (default: true) |
| name_format | TEXT | "last_first" or "first_last" (default: "last_first") |
| default_template_id | INTEGER FK | References templates (default template for new resumes) |
| claude_api_key | TEXT | Claude API key (encrypted) |
| theme | TEXT | "system", "light", or "dark" (default: "system") |
| updated_at | TIMESTAMP | |

### Key decisions
- Bullets stored as JSON arrays so individual bullets can be swapped/reworded in variants without duplication
- Variants use an overrides pattern — inherit from parent targeted resume, only store diffs
- Tags on experiences enable fast filtering when assembling a targeted resume
- Education entries support dateless rendering — when start_date/end_date are null, the `status` field (e.g., "Graduated", "In Progress") renders in place of the date range. This avoids ageism concerns while still showing completion status
- Current roles render as "Start Date to Present" when end_date is null and start_date is set
- Multi-profile support — `profiles` table replaces single-row `user_profile`. All data tables have `profile_id` FK. `app_settings.active_profile_id` tracks the current profile. Sidebar dropdown switches between profiles. Profile duplication copies all data (experiences, skills, templates, targeted resumes, snippet categories, snippets) to a new profile. No authentication — switching is instant via dropdown
- Active profile pre-fills header_info when creating new targeted resumes. Citizenship status + location auto-compose into a single line (e.g., "US Permanent Resident in Peterborough, NH"). Languages render as a separate segment (e.g., "Fluent in English, Dutch, Proficient in German"). Custom header text appended if present. All segments joined with " | " separator
- Export hash prevents creating duplicate versions when content hasn't changed
- App settings stored in DB for easy access from both frontend and backend
- Snippets are fully independent (no variant/overlay pattern) — each is a standalone answer
- Snippet tags are freeform JSON arrays (same pattern as experiences) for maximum flexibility
- Snippets optionally link to experiences/skills for AI-powered relevance matching
- Referential integrity is soft — deleting an experience doesn't cascade. Resumes/snippets that reference deleted IDs gracefully skip them and show a warning in the UI
- Snippet categories are user-managed — created inline from the Snippet Manager, editable/deletable via a manage popover
- Skills section is optional per resume — controlled by including "skills" in section_order. When included, selected skills render grouped by category (e.g., "Languages: Python, Go, TypeScript | Frameworks: React, FastAPI")
- HTML/CSS templates via WeasyPrint instead of LaTeX — zero system dependencies (pip install only), same Jinja2 templating, no special character escaping needed
- Summary/objective section is optional per resume — controlled by including "summary" in section_order and having non-null summary text. Stored directly on targeted_resumes, overridable per variant. Reusable summaries stored as snippets under a "Summary" category — no extra table needed

## PDF Export & Versioning

### Folder structure
```
~/Resumes/                                          (configurable export root)
├── Senior Backend Engineer/
│   ├── Both, Ravi.pdf                              ← latest (always overwritten)
│   └── versions/
│       ├── 2026-03-09_143022_Senior Backend Engineer.pdf
│       ├── 2026-03-15_091500_Senior Backend Engineer.pdf
│       └── 2026-03-20_170845_Senior Backend Engineer.pdf
├── Staff SRE/
│   ├── Both, Ravi.pdf
│   └── versions/
│       ├── 2026-03-10_120000_Staff SRE.pdf
│       └── 2026-03-12_083015_Staff SRE.pdf
```

### Versioning rules
- **File name format:** `YYYY-MM-DD_HHMMSS_Title.pdf` (datetime + target title)
- **Latest always at folder root** as `LastName, FirstName.pdf` — the file you share or upload
- **Versions subfolder** preserves full history
- **Content hash check** (SHA256 of PDF bytes) — recompiling without changes skips creating a new version
- **Auto-export toggle** in settings — when enabled, every compile triggers an export

### Variant exports
Variants export into their parent's folder with the variant name appended:
```
├── Senior Backend Engineer/
│   ├── Both, Ravi.pdf                              ← latest base resume
│   ├── Both, Ravi - Google SRE posting.pdf         ← latest variant
│   └── versions/
│       ├── 2026-03-09_143022_Senior Backend Engineer.pdf
│       └── 2026-03-09_160000_Senior Backend Engineer - Google SRE posting.pdf
```

## Frontend Pages

### Sidebar
All pages share a sidebar with navigation links and a **profile switcher dropdown** at the top. The dropdown shows the active profile name and allows switching to any other profile. Includes a "Manage Profiles" link that opens the Settings page. Switching profiles reloads all data for the newly selected profile.

### 1. Dashboard
Landing page showing targeted resumes as cards. Quick actions: create new, open existing, export PDF. Search and filter bar for finding resumes as the list grows. Each card shows: title, last modified date, experience count, export status indicator.

### 2. Experience Manager
Table view of the master experience list. Add/edit/delete entries. Filter by tags, section type, or full-text search. Bulk import/export option (JSON/CSV) for data portability and backup.

### 3. Skills Manager
List/tag manager for skills, grouped by category. Add/remove skills, reassign categories. Search across all skills.

### 4. Template Manager
Upload/edit HTML/CSS resume templates. Syntax-highlighted editor for HTML and CSS content. Preview compiled output with sample data.

### 5. Resume Builder
Three-panel layout:
- **Left panel:** Filterable list of master experiences (checkboxes to include/exclude)
- **Center panel:** Assembled resume structure with drag-and-drop reordering. Sections include an optional **Summary/Objective** (freeform textarea with "Save to Snippets" and "Load from Snippets" actions — uses "Summary" snippet category), work experience, education, projects, certifications, and an optional **Skills** section (selected skills grouped by category, rendered as a compact comma-separated or tag-style list)
- **Right panel:** Live PDF preview (debounced recompile — triggers 1s after last change, shows loading indicator during compilation)

### 6. Snippet Manager
Two-panel layout:
- **Left panel (340px):** Category filter pills (All, Project Story, Why Here, Leadership, etc.), search bar, scrollable list of snippet cards showing title, content preview, and color-coded tags. Selected snippet highlighted.
- **Right panel:** Full snippet editor — title, category dropdown, tag input with removable pills, content textarea with word count, linked experiences section (searchable, shows compact cards with remove button), linked skills. Copy and Save actions in header.

### 7. Job Optimizer
Two-column layout:
- **Left:** Paste job description. Keyword analysis (matched green, missing red with suggestions).
- **Right:** Resume with suggested edits including a suggested summary/objective. Toggle keyword-only vs AI mode. Accept/reject individual suggestions (bullets and summary independently). Save as variant.
- **Below analysis:** "Relevant Snippets" panel — surfaces snippets whose tags or linked experiences overlap with the job's extracted keywords. In AI mode, Claude suggests snippet rewording alongside resume bullet edits.

### 8. Variant Comparison
Side-by-side diff view comparing a base resume against a variant. Highlights changed bullets, added/removed experiences, and keyword coverage differences.

### 9. Settings
- **Profiles:** List of all profiles with add/edit/delete/duplicate actions. Edit form: name, email, phone, links, citizenship status (dropdown), location (city + state), languages (with fluency level), custom header text. The active profile is highlighted. Duplicate creates a deep copy of all profile data (experiences, skills, templates, snippets, categories)
- **Export:** Root export path, auto-export toggle, name format (Last, First / First Last)
- **Templates:** Default template selection
- **AI:** Claude API key
- **Appearance:** Light/dark mode toggle (respects system preference by default, user override stored in app_settings)
- **Data:** Full database export/import (JSON) for backup and portability

## API Endpoints

### CRUD
All data endpoints are scoped to the active profile (determined by `app_settings.active_profile_id`).

- `GET/POST/PUT/DELETE /api/profiles` — Profile management
- `POST /api/profiles/{id}/duplicate` — Deep-copy a profile (all data)
- `GET/POST/PUT/DELETE /api/experiences` — Scoped to active profile
- `POST /api/experiences/import` — Bulk import experiences (JSON/CSV)
- `GET /api/experiences/export` — Bulk export experiences (JSON/CSV)
- `GET/POST/PUT/DELETE /api/skills` — Scoped to active profile
- `GET/POST/PUT/DELETE /api/templates` — Scoped to active profile
- `GET/POST/PUT/DELETE /api/resumes` — Scoped to active profile
- `GET/POST/PUT/DELETE /api/resumes/{id}/variants`
- `GET/POST/PUT/DELETE /api/snippet-categories` — Scoped to active profile
- `GET/POST/PUT/DELETE /api/snippets` — Scoped to active profile
- `GET /api/snippets?category_id=1&tags=system-design,frontend` — Filtered snippet query
- `GET/PUT /api/settings` — App settings (includes active_profile_id)

### Actions
- `POST /api/compile` — Render and return PDF. Body: `{resume_id, variant_id?}`
- `POST /api/export/{resume_id}` — Compile, version-check, and save to export directory
- `POST /api/export/{resume_id}/variants/{variant_id}` — Export a specific variant
- `POST /api/export/all` — Batch export all targeted resumes (latest versions)
- `POST /api/analyze` — Keyword match analysis. Body: `{resume_id, variant_id?, job_description}`
- `POST /api/optimize` — AI-powered suggestions. Body: `{resume_id?, variant_id?, snippet_id?, job_description, mode: "keyword"|"ai"}`
- `GET /api/compare?base_id={resume_id}&variant_id={variant_id}` — Compute diff between base resume and variant: changed bullets, added/removed experiences, keyword coverage delta
- `POST /api/snippets/relevant` — Ranked snippets for a job. Body: `{job_description, limit?}`
- `POST /api/data/export` — Full database export as JSON
- `POST /api/data/import` — Import database from JSON backup

## HTML→PDF Rendering Pipeline

1. Load template's HTML and CSS content
2. Resolve targeted resume's selected experiences, header info (compose subtitle line from citizenship_status + location, languages, custom_header_text), summary text
3. Resolve selected skills grouped by category for the Skills section (if included in section_order)
4. Apply variant overrides if applicable
5. Use Jinja2 to render data into HTML template
6. Pass rendered HTML + CSS to WeasyPrint, return PDF bytes
7. If auto-export enabled: hash PDF, compare to last_export_hash, save versioned copy if changed

## PDF Export Pipeline

1. Compile resume via HTML→PDF Rendering Pipeline
2. Compute SHA256 hash of PDF bytes
3. Compare against `last_export_hash` on the targeted_resume/variant
4. If hash differs (content changed):
   a. Determine export folder: `{export_root}/{export_folder_name or resume name}/`
   b. Save latest as `{LastName, FirstName}.pdf` (or variant: `{LastName, FirstName} - {variant name}.pdf`)
   c. Save versioned copy to `versions/{YYYY-MM-DD_HHMMSS}_{title}.pdf`
   d. Update `last_export_hash` in database
5. If hash matches: skip (no new version needed)

## Keyword Analyzer

1. Parse job description — extract key terms, required skills, technologies
2. Compare against resume's current content and full master experience bank
3. Return: matched keywords, missing keywords, candidate experiences/bullets from master list

## AI Optimizer (Claude API)

1. Send current resume bullets + summary + job description as context
2. Request targeted rewording emphasizing relevant experience
3. Return suggestions as diffs (original bullet -> suggested bullet, original summary -> suggested summary) for user to accept/reject individually
4. **Snippet mode:** When optimizing a snippet, send snippet content + linked experience bullets + job description, return reworded snippet tailored to the role
5. **Summary mode:** Generate or reword a professional summary based on job description + selected experiences + existing summary (if any)

## Snippet Relevance Engine

When a job description is pasted in the Job Optimizer:
1. Extract keywords and required skills from the job description
2. Score each snippet by overlap: tags matching extracted keywords + linked experiences/skills matching job requirements
3. Return ranked list of relevant snippets with match scores
4. In AI mode, Claude can suggest snippet rewording alongside resume bullet edits

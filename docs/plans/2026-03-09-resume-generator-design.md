# Resume Generator — Design Document

## Overview

A local web application for generating targeted, LaTeX-based resumes. Users maintain a master list of work experiences and skills, create targeted resumes for specific job titles, and optimize variants for individual job postings using keyword analysis and optional AI-powered suggestions.

## Tech Stack

- **Backend:** FastAPI (Python), SQLite, Jinja2 for LaTeX templating
- **Frontend:** React (Vite), Tailwind CSS, shadcn/ui
- **LaTeX:** Local pdflatex/xelatex (TeX Live or similar)
- **AI (optional):** Claude API for resume optimization

## Architecture

Two-service local app:

- **FastAPI backend** — Data management, LaTeX compilation, keyword analysis, LLM optimization
- **React frontend** — UI for managing experiences, assembling resumes, previewing PDFs

## Data Model

### experiences
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| company | TEXT | Company name |
| title | TEXT | Job title |
| start_date | TEXT | Start date |
| end_date | TEXT | End date (nullable for current) |
| bullets | JSON | Array of bullet point strings |
| tags | JSON | Array of skill/category tags |
| section_type | TEXT | work, education, project, certification, etc. |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### skills
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | |
| name | TEXT | Skill name |
| category | TEXT | language, framework, tool, soft skill, etc. |

### templates
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | |
| name | TEXT | Template name |
| latex_content | TEXT | Full .tex template with Jinja2 placeholders |
| description | TEXT | |
| created_at | TIMESTAMP | |

### targeted_resumes
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | |
| name | TEXT | e.g. "Senior Backend Engineer" |
| template_id | INTEGER FK | References templates |
| header_info | JSON | name, email, phone, links |
| selected_experience_ids | JSON | Ordered array of experience IDs |
| selected_skill_ids | JSON | Array of skill IDs |
| section_order | JSON | Ordered array of section types |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### variants
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | |
| targeted_resume_id | INTEGER FK | References targeted_resumes |
| name | TEXT | e.g. "Google SRE posting" |
| job_description | TEXT | Full text of the job posting |
| overrides | JSON | Modified bullets, reordered sections, added/removed experiences |
| keyword_analysis | JSON | Matched/missing keywords |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### Key decisions
- Bullets stored as JSON arrays so individual bullets can be swapped/reworded in variants without duplication
- Variants use an overrides pattern — inherit from parent targeted resume, only store diffs
- Tags on experiences enable fast filtering when assembling a targeted resume

## Frontend Pages

### 1. Dashboard
Landing page showing targeted resumes as cards. Quick actions: create new, open existing, export PDF.

### 2. Experience Manager
Table view of the master experience list. Add/edit/delete entries. Filter by tags, section type, or search text. Bulk import option (JSON/CSV).

### 3. Skills Manager
List/tag manager for skills, grouped by category.

### 4. Template Manager
Upload/edit LaTeX templates. Syntax-highlighted editor for .tex content. Preview compiled output.

### 5. Resume Builder
Three-panel layout:
- **Left panel:** Filterable list of master experiences (checkboxes to include/exclude)
- **Center panel:** Assembled resume structure with drag-and-drop reordering
- **Right panel:** Live PDF preview (recompiles on changes)

### 6. Job Optimizer
Two-column layout:
- **Left:** Paste job description. Keyword analysis (matched green, missing red with suggestions).
- **Right:** Resume with suggested edits. Toggle keyword-only vs AI mode. Accept/reject individual suggestions. Save as variant.

### 7. Settings
Configure header info, Claude API key, default LaTeX compiler path.

## API Endpoints

### CRUD
- `GET/POST/PUT/DELETE /api/experiences`
- `GET/POST/PUT/DELETE /api/skills`
- `GET/POST/PUT/DELETE /api/templates`
- `GET/POST/PUT/DELETE /api/resumes`
- `GET/POST/PUT/DELETE /api/resumes/{id}/variants`

### Actions
- `POST /api/compile` — Render LaTeX template with resume data, run pdflatex, return PDF
- `POST /api/analyze` — Keyword match analysis: job description + resume ID
- `POST /api/optimize` — AI-powered suggestions: job description + resume ID + mode (keyword/AI)

## LaTeX Rendering Pipeline

1. Load template's .tex content
2. Resolve targeted resume's selected experiences, skills, header info
3. Apply variant overrides if applicable
4. Use Jinja2 to inject data into LaTeX placeholders
5. Write to temp .tex file, run pdflatex, return PDF bytes

## Keyword Analyzer

1. Parse job description — extract key terms, required skills, technologies
2. Compare against resume's current content and full master experience bank
3. Return: matched keywords, missing keywords, candidate experiences/bullets from master list

## AI Optimizer (Claude API)

1. Send current resume bullets + job description as context
2. Request targeted rewording emphasizing relevant experience
3. Return suggestions as diffs (original bullet -> suggested bullet) for user to accept/reject individually

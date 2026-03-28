# BaanResumeGen — Task List

41 tasks organized by implementation phase. Dependencies shown as "Blocked by" — a task cannot start until its blockers are complete.

## Task Index

### Foundation
| Task | Phase | Status | Blocked by |
|------|-------|--------|------------|
| [01 — Project scaffolding](./01-project-scaffolding.md) | 1 | done | — |
| [02 — Database schema & migrations](./02-database-schema.md) | 2 | done | #1 |
| [03 — Backend data models & Pydantic schemas](./03-data-models.md) | 2a | done | #2 |

### Backend CRUD APIs
| Task | Phase | Status | Blocked by |
|------|-------|--------|------------|
| [04 — CRUD API: Experiences](./04-crud-experiences.md) | 3a | done | #3 |
| [05 — CRUD API: Skills](./05-crud-skills.md) | 3b | done | #3 |
| [06 — CRUD API: Templates](./06-crud-templates.md) | 3c | done | #3 |
| [07 — CRUD API: Targeted Resumes & Variants](./07-crud-resumes-variants.md) | 3d | done | #3 |
| [08 — CRUD API: Snippets & Categories](./08-crud-snippets.md) | 3e | done | #3 |
| [09 — CRUD API: Profiles & Settings](./09-crud-profile-settings.md) | 3f | done | #3 |

### Backend Pipelines & Engines
| Task | Phase | Status | Blocked by |
|------|-------|--------|------------|
| [10 — HTML-to-PDF rendering pipeline](./10-rendering-pipeline.md) | 4 | done | #6, #7, #9 |
| [11 — PDF export & versioning system](./11-pdf-export.md) | 5 | done | #10, #9 |
| [12 — Keyword analyzer](./12-keyword-analyzer.md) | 6 | done | #4, #7 |
| [13 — AI optimizer (Claude API)](./13-ai-optimizer.md) | 7 | done | #9, #12 |
| [14 — Snippet relevance engine](./14-snippet-relevance.md) | 8 | done | #8, #12 |
| [15 — Variant comparison API](./15-variant-comparison-api.md) | 9 | done | #7 |
| [16 — Data export/import API](./16-data-export-import.md) | 10 | done | #3 |

### Frontend
| Task | Phase | Status | Blocked by |
|------|-------|--------|------------|
| [17 — Frontend shell & routing](./17-frontend-shell.md) | 11 | done | #1 |
| [18 — Dark mode & theming](./18-dark-mode.md) | 11a | done | #17 |
| [19 — Dashboard page](./19-dashboard.md) | 12 | done | #17, #7, #11 |
| [20 — Experience Manager page](./20-experience-manager.md) | 13 | done | #17, #4 |
| [21 — Skills Manager page](./21-skills-manager.md) | 14 | done | #17, #5 |
| [22 — Template Manager page](./22-template-manager.md) | 15 | done | #17, #6 |
| [23 — Resume Builder page](./23-resume-builder.md) | 16 | done | #17, #10, #4, #5, #8 |
| [24 — Snippet Manager page](./24-snippet-manager.md) | 17 | done | #17, #8 |
| [25 — Job Optimizer page](./25-job-optimizer.md) | 18 | done | #17, #12, #13, #14, #7 |
| [26 — Variant Comparison page](./26-variant-comparison.md) | 19 | done | #17, #15 |
| [27 — Settings page](./27-settings.md) | 20 | done | #17, #9, #16 |

### Cross-cutting
| Task | Phase | Status | Blocked by |
|------|-------|--------|------------|
| [28 — Default HTML/CSS resume template](./28-default-template.md) | 21 | done | #6 |
| [29 — API key encryption](./29-api-key-encryption.md) | 22 | done | #9 |
| [30 — Soft referential integrity & orphan warnings](./30-soft-referential-integrity.md) | 23 | done | #7, #8 |
| [31 — Error handling & loading states](./31-error-handling.md) | 24 | done | #17 |
| [32 — Integration & smoke tests](./32-integration-tests.md) | 25 | done | #11, #13, #14, #15, #23, #25, #27 |

### Enhancements
| Task | Phase | Status | Blocked by |
|------|-------|--------|------------|
| [33 — Resume card redesign (Variant A)](./33-resume-card-redesign.md) | 26 | done | #19 |
| [34 — Fix sidebar active state for Job Optimizer & Variant Comparison](./34-sidebar-active-state.md) | 27 | done | #17 |
| [35 — Redesign Job Optimizer action area](./35-optimizer-mode-toggle.md) | 28 | done | #25 |
| [36 — API key verification in Settings](./36-api-key-verify.md) | 29 | done | #27, #29 |
| [37 — Debug AI optimization end-to-end](./37-ai-optimize-debug.md) | 30 | pending | #36 |
| [38 — Friendly API key verification messages](./38-friendly-verify-messages.md) | 31 | done | #36 |
| [39 — Remove deprecated resume.summary field](./39-remove-resume-summary-field.md) | 32 | done | — |
| [40 — Always use live profile in rendering](./40-sync-profile-to-resume.md) | 33 | done | #23 |
| [41 — Import resume from PDF/DOCX](./41-import-resume-pdf.md) | 34 | done | #19, #4, #5 |

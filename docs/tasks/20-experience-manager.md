# Task 20 — Experience Manager page

**Phase:** 13
**Status:** pending
**Blocked by:** #17, #4
**Blocks:** —

## Description

Table view of master experience list. Add/edit/delete with modal or inline form. Fields: company, title, start_date, end_date, status (shown when section_type is education — dropdown or text input for "Graduated", "In Progress", "Expected 2027"), gpa (shown when section_type is education — text input for "3.8", "3.8/4.0", "magna cum laude"), bullets (editable list), tags (pill input), section_type dropdown. When section_type is education, dates become optional and status and GPA fields are shown prominently. Filter by tags, section_type, full-text search. Bulk import/export (JSON/CSV).

## Tests

- CRUD form interactions
- Education entries with status and GPA instead of dates
- Filter/search
- Bulk import/export UI

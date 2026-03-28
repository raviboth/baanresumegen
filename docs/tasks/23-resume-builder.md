# Task 23 — Resume Builder page

**Phase:** 16
**Status:** done
**Blocked by:** #17, #10, #4, #5, #8
**Blocks:** #32

## Description

Three-panel layout. Left: filterable master experience list with checkboxes to include/exclude, filter by tags/section_type; also skill selection checkboxes grouped by category. Center: assembled resume structure with drag-and-drop reordering of sections (summary, work, education, projects, certifications, skills) and bullets. Summary section: freeform textarea with "Save to Snippets" button (saves to "Summary" snippet category, auto-created if needed) and "Load from Snippets" dropdown (filters by Summary category). Skills section shows selected skills grouped by category. Section order persisted to targeted_resumes.section_order. Right: live PDF preview with debounced recompile (1s after last change), loading indicator during compilation. Template selector. Save and Export actions.

## Tests

- Experience/skill selection
- Summary textarea with save/load snippet actions
- Drag-and-drop reorder persists to section_order
- PDF preview renders
- Save/export actions

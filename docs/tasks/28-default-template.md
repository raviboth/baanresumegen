# Task 28 — Default HTML/CSS resume template

**Phase:** 21
**Status:** pending
**Blocked by:** #6
**Blocks:** —

## Description

Recreate the user's existing resume layout as an HTML/CSS template with Jinja2 placeholders. Layout: centered header (name, contact info, links, subtitle line composed from citizenship+location | languages | custom text), optional summary/objective paragraph, section headers (bold, left-aligned), experience entries (italic title/company + right-aligned dates OR status text when dates are null), bullet lists, education line. Date rendering: both dates → "April 2022 to August 2025", start_date only → "April 2022 to Present", no dates → status field (e.g., "Status - Graduated"). Summary renders as a paragraph between header and first experience section when present. Add support for an optional Skills section that renders selected skills grouped by category (e.g., "Languages: Python, Go | Frameworks: React, FastAPI"). CSS should match the existing resume's fonts, spacing, margins, and bullet style. Seed into the templates table on first run.

## Tests

- Template renders with sample data without errors
- Header subtitle line composes correctly from structured fields
- Current role renders "to Present" when end_date is null
- Education renders with status instead of dates when dates are null
- GPA renders next to degree when present
- Summary paragraph renders when provided and hidden when null
- Skills section renders grouped by category
- Seed insertion verified

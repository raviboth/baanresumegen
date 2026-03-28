# Task 10 — HTML-to-PDF rendering pipeline (WeasyPrint)

**Phase:** 4
**Status:** pending
**Blocked by:** #6, #7, #9
**Blocks:** #11, #23

## Description

POST /api/compile — render and return PDF. Pipeline: load template HTML + CSS, resolve selected experiences/skills/header_info/summary, compose header subtitle line (citizenship_status + location → "US Permanent Resident in City, ST", languages → "Fluent in X, Y, Proficient in Z", custom_header_text, joined with " | "), resolve skills grouped by category if "skills" in section_order, render summary paragraph if "summary" in section_order and summary is non-null, render date ranges: both dates → "Start to End", start only → "Start to Present", no dates → show status field instead, render gpa for education entries when present (e.g., next to degree title), apply variant overrides (including summary override) if applicable, Jinja2 render into HTML, WeasyPrint HTML-to-PDF, return PDF bytes. Handle rendering errors gracefully. No external system dependencies — WeasyPrint is a pip package.

## Tests

- Unit tests for each pipeline step including header subtitle composition, date/Present/status rendering, and GPA rendering logic (template loading, experience resolution, skill grouping, summary rendering, variant override application, Jinja2 rendering)
- Integration test producing valid PDF bytes
- Error handling for bad templates

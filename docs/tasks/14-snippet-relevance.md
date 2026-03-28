# Task 14 — Snippet relevance engine

**Phase:** 8
**Status:** pending
**Blocked by:** #8, #12
**Blocks:** #25, #32

## Description

POST /api/snippets/relevant — ranked snippets for a job. Extract keywords from job description, score each snippet by: tag overlap with extracted keywords + linked experiences/skills matching job requirements, return ranked list with match scores. Used by Job Optimizer "Relevant Snippets" panel.

## Tests

- Scoring logic (tag overlap, linked experience/skill matching)
- Ranked output ordering
- Edge cases (no matches, all matches)

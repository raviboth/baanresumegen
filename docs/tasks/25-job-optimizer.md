# Task 25 — Job Optimizer page

**Phase:** 18
**Status:** pending
**Blocked by:** #17, #12, #13, #14, #7
**Blocks:** #32

## Description

Two-column layout. Left: paste job description textarea, keyword analysis display (matched=green, missing=red with suggestions). Right: resume with suggested edits including suggested summary/objective, toggle keyword-only vs AI mode, accept/reject individual suggestions (bullets and summary independently), Save as Variant button (calls variant CRUD endpoint). Below: Relevant Snippets panel — calls POST /api/snippets/relevant, renders ranked snippets with match score badges, Copy and AI Tailor buttons per snippet.

## Tests

- Keyword analysis rendering
- Accept/reject suggestions including summary
- Save as variant
- Relevant snippets integration

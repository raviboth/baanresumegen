# Task 30 — Soft referential integrity & orphan warnings

**Phase:** 23
**Status:** pending
**Blocked by:** #7, #8
**Blocks:** —

## Description

When rendering resumes, snippets, or any view that references experience/skill IDs: gracefully skip deleted IDs instead of erroring. Surface warnings in the UI (e.g., "2 experiences referenced by this resume no longer exist"). Apply to: targeted_resumes.selected_experience_ids, targeted_resumes.selected_skill_ids, variants.overrides, snippets.linked_experience_ids, snippets.linked_skill_ids.

## Tests

- Graceful skip when referenced IDs are deleted
- Warning message generation
- All five reference points covered

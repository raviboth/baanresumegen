# Task 32 — Integration & smoke tests

**Phase:** 25
**Status:** pending
**Blocked by:** #11, #13, #14, #15, #23, #25, #27
**Blocks:** —

## Description

Final integration and smoke test pass across the full application. Key end-to-end flows: create experience, build resume, compile PDF, export with versioning. Create snippet, link to experience, surface in Job Optimizer. Optimize resume, save as variant, compare variants. Full data export/import round-trip. Verify soft referential integrity across all paths. This task covers cross-cutting integration only — individual unit/API tests are embedded in each task.

## Tests

- Resume compile flow: create profile -> add experiences -> create template -> create targeted resume -> compile -> verify PDF bytes returned
- Export flow: compile -> export -> verify file exists at expected path with correct naming
- Variant flow: create variant with overrides -> compile -> verify overrides applied in output
- Keyword analysis: submit job description -> verify matched/missing keywords returned
- AI optimization: submit resume + job description -> verify suggestions returned (mock Claude API)
- Snippet relevance: create snippets with tags -> submit job description -> verify ranked results
- Data export/import: export full DB -> import to fresh DB -> verify data integrity
- Profile duplication: duplicate profile -> verify all related data copied
- Soft referential integrity: delete experience referenced by resume -> verify warning returned, resume still loads

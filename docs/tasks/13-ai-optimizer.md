# Task 13 — AI optimizer (Claude API)

**Phase:** 7
**Status:** pending
**Blocked by:** #9, #12
**Blocks:** #25, #32

## Description

POST /api/optimize — AI-powered suggestions. Modes: "keyword" (rule-based) and "ai" (Claude API). Send current resume bullets + summary + job description, return suggestions as diffs (original to suggested) for accept/reject. Summary mode: generate or reword a professional summary based on job description + selected experiences + existing summary. Snippet mode: when snippet_id is provided, send snippet content + linked experience bullets + job description, return reworded snippet. Requires claude_api_key in app_settings.

## Tests

- Mocked Claude API responses
- Keyword mode vs AI mode
- Summary suggestion generation
- Snippet mode with snippet_id
- Error handling for missing/invalid API key

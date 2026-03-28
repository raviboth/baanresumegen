# Task 39 — Remove deprecated resume.summary text field

**Phase:** 32
**Status:** done
**Blocked by:** —
**Blocks:** —

## Problem

`targeted_resumes.summary` is a legacy text field that duplicates functionality now handled by summary experiences (`section_type: "summary"`). The Resume Builder UI only works with summary experiences, but the renderer and services fall back to `resume.summary`, creating confusion when the two are out of sync.

## Solution

Remove all reads of `resume.summary` from backend services. The renderer already prefers summary experiences — just remove the fallback. Keep the DB column to avoid a migration (it's nullable and harmless), but stop populating or reading it.

### Backend changes

- `renderer.py` line 185: remove `resume.summary` fallback — use empty string if no summary experiences
- `ai_optimizer.py` line 96: get summary from summary experiences instead of `resume.summary`
- `keyword_analyzer.py` line 224: get summary from summary experiences instead of `resume.summary`
- `comparison.py` line 53: get summary from summary experiences instead of `resume.summary`
- `targeted_resume.py` line 119: stop setting `summary=data.summary` on create
- `profile.py` line 248: stop copying `summary` on profile duplicate

### Schema/type changes

- `targeted_resume.py` schemas: remove `summary` from Create/Update/Response (or keep in Response as deprecated null)
- `frontend/src/types/resume.ts`: remove `summary` field

## Acceptance criteria

- No service reads `resume.summary` — all summary content comes from summary experiences
- Creating/updating a resume no longer accepts a `summary` field
- Existing summary experiences continue to render correctly in builder and PDF
- Keyword analyzer and AI optimizer pull summary from summary experiences

## Tests

- Existing integration tests pass
- Resume with summary experiences renders correctly
- Resume without summary experiences renders with no summary (not a stale text field)

# Task 40 — Always use live profile data in resume rendering

**Phase:** 33
**Status:** done
**Blocked by:** #23
**Blocks:** —

## Problem

When a resume is created, `header_info` (name, email, phone, links, etc.) is snapshotted from the active profile. If the user later updates their profile, existing resumes keep stale data.

## Solution

Instead of a manual "Sync" button, the renderer now always builds header data from the live profile at compile time. The stored `header_info` is effectively ignored during rendering.

### What changed

- `renderer.py` — header section now calls `_build_header_info(profile)` directly instead of reading from `resume.header_info`
- The backend sync endpoint (`POST /api/resumes/{id}/sync-profile`) and frontend hook (`useSyncResumeProfile`) were added but the button was removed since it's unnecessary — rendering is always live

### What's preserved

- `header_info` column still exists in the DB (no migration needed)
- `_build_header_info()` is still called on resume creation (populates the snapshot)
- The sync endpoint remains available as an API if needed

## Acceptance criteria

- PDF always renders with current profile data, no manual sync needed
- Editing profile and recompiling a resume immediately shows updated contact info

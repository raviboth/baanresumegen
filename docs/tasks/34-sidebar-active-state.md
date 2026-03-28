# Task 34 — Fix sidebar active state for Job Optimizer and Variant Comparison

**Phase:** 27
**Status:** done
**Blocked by:** #17
**Blocks:** —

## Problem

When navigating to `/resumes/:id/optimize` (Job Optimizer) or `/resumes/:id/compare` (Variant Comparison), the sidebar highlights **Resume Builder** instead of the correct page. This happens because:

1. Resume Builder uses `activePrefix: "/resumes"` which greedily matches all `/resumes/*` routes including optimize and compare.
2. Job Optimizer and Variant Comparison nav items are hardcoded as `disabled: true` with placeholder paths (`/resumes/_/optimize`), so they never become active or navigable.

## Root cause

`Sidebar.tsx` lines 42-68: `getNavItems()` defines the nav structure. The `activePrefix` matching logic (line 249-251) does a simple `startsWith` check with no exclusions for sub-routes.

## Solution

Make the sidebar context-aware of the current resume ID so that:

1. **Resume Builder** highlights only on `/resumes/:id` (exact), not on `/resumes/:id/optimize` or `/resumes/:id/compare`.
2. **Job Optimizer** highlights on `/resumes/:id/optimize` and links to the correct resume's optimize page.
3. **Variant Comparison** highlights on `/resumes/:id/compare` and links to the correct resume's compare page.
4. When no resume is selected (user is on Dashboard or other pages), Job Optimizer and Variant Comparison remain disabled with their current "Select a resume first" tooltip.

### Implementation approach

- Use `useMatch` or parse `location.pathname` in `getNavItems()` (or its caller) to extract the current `:id` from `/resumes/:id/*` routes.
- Replace `activePrefix` on Resume Builder with a smarter match that excludes `/optimize` and `/compare` suffixes.
- Add `activePrefix` values for Job Optimizer (`/optimize` suffix) and Variant Comparison (`/compare` suffix).
- When a resume ID is available, update the `to` and `disabled` props for Job Optimizer and Variant Comparison dynamically.

### Files to change

- `frontend/src/components/layout/Sidebar.tsx` — `getNavItems()` and active state logic

## Acceptance criteria

- On `/resumes/5`, Resume Builder is highlighted, Job Optimizer and Variant Comparison are enabled and link to `/resumes/5/optimize` and `/resumes/5/compare`
- On `/resumes/5/optimize`, Job Optimizer is highlighted (not Resume Builder)
- On `/resumes/5/compare`, Variant Comparison is highlighted (not Resume Builder)
- On `/` or any non-resume page, Job Optimizer and Variant Comparison show as disabled with "Select a resume first" tooltip
- Clicking the optimize banner on a Dashboard card navigates to the correct page AND the sidebar reflects it

## Tests

- Sidebar highlights correct item for each `/resumes/:id/*` sub-route
- Job Optimizer and Variant Comparison are disabled when no resume context
- Job Optimizer and Variant Comparison are enabled and link correctly when resume context exists

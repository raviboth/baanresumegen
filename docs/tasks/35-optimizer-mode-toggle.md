# Task 35 — Redesign Job Optimizer action area

**Phase:** 28
**Status:** done
**Blocked by:** #25
**Blocks:** —

## Problem

The Job Optimizer's action area has three overlapping controls that create confusion:

1. **Toggle switch** — picks between "Keyword Only" / "AI Mode", but only shows the current selection
2. **"Analyze Keywords" button** — always runs keyword gap analysis (ignores the toggle)
3. **"AI Optimize" button** — runs suggestions using the toggle's mode

This is redundant and confusing because:
- "Analyze Keywords" and the toggle's "Keyword Only" sound like the same thing but do different things
- The toggle only affects "AI Optimize" but there's no visual connection between them
- Users must understand three controls to perform a two-step task

### Current implementation

`JobOptimizer.tsx` lines 480-528: toggle switch + two action buttons side by side.

## Solution

Replace all three controls with a clear **two-step flow**:

### Step 1 — Find gaps

A single full-width **"Analyze Keywords"** button (primary/dark). Always runs keyword analysis + relevant snippets fetch. No mode selection needed — this is always rule-based.

Helper text below: "Extracts keywords from the JD and shows matched vs. missing"

### Step 2 — Get suggestions

A **segmented control** to pick the suggestion mode:
- **Keyword Fill** (left, default): text-cursor-input icon. Appends missing keywords to bullets/summary mechanically. No API key required.
- **AI Rewrite** (right): sparkles icon. Claude rewrites content to naturally incorporate keywords. Requires API key.

Below the segmented control, a full-width **"Get Suggestions"** button (blue/accent) that runs the optimize endpoint with the selected mode.

Helper text below updates based on the selected mode:
- Keyword Fill: "Appends missing keywords to your bullets and summary"
- AI Rewrite: "Claude rewrites your bullets and summary to match the JD"

A divider separates the two steps visually.

### What changes

- **Remove**: toggle switch, separate "AI Optimize" button
- **Keep**: "Analyze Keywords" button (repositioned as step 1)
- **Add**: segmented control for mode, "Get Suggestions" button, step labels, helper text
- The `aiMode` state still drives the optimize call — the segmented control just replaces the toggle as its setter

### Files to change

- `frontend/src/pages/JobOptimizer.tsx` — replace lines 480-528 (toggle + buttons) with the two-step layout

## Acceptance criteria

- Toggle switch is removed
- "Analyze Keywords" is a standalone step 1 button
- Segmented control shows both "Keyword Fill" and "AI Rewrite" simultaneously
- "Get Suggestions" button runs optimization with the selected mode
- Helper text updates to describe the selected mode
- Default mode is Keyword Fill (no API key required)
- Existing functionality preserved: analysis results, optimization suggestions, snippet relevance

## Mockup reference

`docs/misc-components.pen`:
- Current full action area (node `P7j5Z`) — shows the problem
- Proposed two-step flow (node `iU5TD`) — shows the solution
- Segmented control states: Keywords selected (node `yPCpn`), AI selected (node `NPGqD`)

## Tests

- Analyze Keywords button triggers keyword analysis and snippet fetch
- Segmented control shows both modes, default is Keyword Fill
- Switching segments updates the description text
- Get Suggestions button runs optimization with the correct mode
- Both steps work independently (can analyze without getting suggestions)

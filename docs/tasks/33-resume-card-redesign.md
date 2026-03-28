# Task 33 — Resume card redesign (Variant A)

**Phase:** 26
**Status:** done
**Blocked by:** #19
**Blocks:** —

## Description

Replace the current resume card on the Dashboard with Variant A from the mockup at `docs/resume-card-mockup.pen`. The goal is to surface the "Optimize" action prominently and put delete directly on the card with a confirmation dialog, removing the three-dot dropdown menu entirely.

### Card layout (top to bottom)

1. **Header row** — resume name (bold, truncated), "Updated X ago" subtitle, and a small ghost trash icon button (28x28, gray border, gray icon) in the top-right corner.
2. **Badges row** — variant count (filled gray badge with file-text icon), experience count (outlined badge), and export status (green dot + "Exported" label, or gray dot + "Not exported").
3. **Divider** — 1px border line.
4. **Optimize banner** — light blue background (#EFF6FF), sparkles icon, "Optimize for a Job" title in blue, "Paste a JD to tailor this resume" description in gray, chevron-right icon. Clicking navigates to `/resumes/:id/optimize`.
5. **Divider** — 1px border line.
6. **Footer** — two equal-width buttons: "Edit" (outlined) and "Export PDF" (filled dark). Edit navigates to `/resumes/:id`, Export triggers PDF export.

### Delete confirmation dialog

When the trash icon is clicked, show an AlertDialog (shadcn/ui) with:
- Warning icon in a red circle
- Title: "Delete resume?"
- Description: "This will permanently delete \"{resume name}\" and all its variants. This action cannot be undone."
- Two buttons: "Cancel" (outlined) and "Delete" (red filled with trash icon)
- On confirm, call the existing delete API and show a toast

### What to remove

- The `DropdownMenu` / three-dot button currently on the card
- The `onOptimize` prop no longer comes from the dropdown — it's the banner click

## Acceptance criteria

- Three-dot dropdown menu is fully removed from ResumeCard
- Optimize banner is visible on every card without hovering
- Delete button is visible on every card (no hover-to-reveal)
- Delete shows confirmation dialog before calling API
- All existing functionality preserved: edit, export, optimize navigation
- Card matches Variant A mockup in `docs/resume-card-mockup.pen`

## Tests

- Card renders with correct layout (title, badges, optimize banner, footer)
- Delete button opens confirmation dialog
- Confirming delete calls DELETE API and removes card
- Canceling delete closes dialog without side effects
- Optimize banner navigates to `/resumes/:id/optimize`
- Edit and Export buttons work as before

## Mockup reference

`docs/resume-card-mockup.pen` — Variant A (node `2AjVu`) and Delete Confirmation Dialog (node `gQFUS`)

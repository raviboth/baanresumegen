# Task 17 — Frontend shell & routing

**Phase:** 11
**Status:** pending
**Blocked by:** #1
**Blocks:** #18, #19, #20, #21, #22, #23, #24, #25, #26, #27, #31

## Description

Set up React Router with 9 routes matching the design: Dashboard (/), Experience Manager (/experiences), Skills Manager (/skills), Template Manager (/templates), Resume Builder (/resumes/:id), Snippet Manager (/snippets), Job Optimizer (/resumes/:id/optimize), Variant Comparison (/resumes/:id/compare), Settings (/settings). Shared layout with sidebar nav (Dashboard, Experiences, Skills, Snippets, Templates, Settings) and **profile switcher dropdown** at the top of the sidebar — shows active profile name, lists all profiles, switching reloads all data via TanStack Query invalidation. Includes "Manage Profiles" link to Settings. Apply WCAG-compliant color palette from design doc as Tailwind CSS variables.

## Tests

- Each route renders correct component
- Sidebar nav links work
- Profile switcher dropdown shows active profile
- Switching profiles invalidates queries

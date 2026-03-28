# Task 38 — Friendly API key verification messages

**Phase:** 31
**Status:** done
**Blocked by:** #36
**Blocks:** —

## Problem

When verifying the API key in Settings, error responses show raw JSON or technical API error strings. These aren't helpful for users who don't know what "AuthenticationError" means or how to fix it.

## Solution

Map known error responses to friendly, actionable messages on the frontend. The backend already returns structured `{valid, error}` — the frontend just needs to translate the error strings into human-readable guidance.

### Message mapping

| Backend error contains | Friendly message |
|---|---|
| (valid: true) | "API key is valid — AI Rewrite is ready to use" |
| "No API key configured" | "No API key entered. Paste your key above and save it first." |
| "authentication failed" | "This API key is not valid. Check that you copied the full key from console.anthropic.com." |
| "lacks required permissions" | "This API key doesn't have permission to use Claude. Check your API key settings at console.anthropic.com." |
| "API error" / network / other | "Could not reach the Claude API. Check your internet connection and try again." |
| credits/billing related | "Your API account may not have credits. Add credits at console.anthropic.com." |

### Implementation

- Add a helper function in `Settings.tsx` (or inline in the component) that takes the verify result and returns `{message: string, hint?: string}`
- The hint is an optional second line with a link or next step
- Display the message in the existing green/red banner
- Optionally make "console.anthropic.com" a clickable link

### Files to change

- `frontend/src/pages/Settings.tsx` — `AIIntegrationSection`, add message mapping before rendering the verification result banner

## Acceptance criteria

- No raw JSON or technical error strings shown to the user
- Each error state has a clear, actionable message
- Success message confirms AI Rewrite is ready
- Messages help the user fix the problem (not just report it)

## Tests

- Valid key shows friendly success message
- Invalid key shows friendly error with guidance
- Missing key shows prompt to enter and save first
- Network error shows connectivity guidance

# Task 36 — Add API key verification button in Settings

**Phase:** 29
**Status:** done
**Blocked by:** #27, #29
**Blocks:** —

## Problem

After entering a Claude API key in Settings, there's no way to verify it works. The user has to navigate to the Job Optimizer, paste a JD, select AI Rewrite, and click Get Suggestions — only to find out the key is invalid. This is a poor feedback loop.

### Current implementation

`Settings.tsx` `AIIntegrationSection` (line 681): input field + save button. No validation beyond saving.

## Solution

Add a **"Verify"** button next to the Save button that makes a lightweight API call to confirm the key is valid.

### Backend

Add a new endpoint `POST /api/settings/verify-api-key` that:

1. Reads the stored (encrypted) API key from `app_settings`
2. Makes a minimal Claude API call (e.g., `messages.create` with a tiny prompt like "Say ok" and `max_tokens: 1`)
3. Returns `{ "valid": true }` on success
4. Returns `{ "valid": false, "error": "..." }` on `AuthenticationError` or missing key
5. Catches network/API errors and returns appropriate error messages

This should be a dedicated endpoint (not reusing optimize) so it's fast, cheap, and doesn't require a resume or JD.

### Frontend

In the `AIIntegrationSection`:

1. Add a **"Verify"** button (outline variant) next to Save
2. On click, call `POST /api/settings/verify-api-key`
3. Show result as:
   - Success: green checkmark + "API key is valid"
   - Failure: red X + error message (e.g., "Invalid API key", "Authentication failed")
   - Loading: spinner while checking
4. The verify button should be disabled if no key is entered

### Files to change

- `backend/app/routers/settings.py` — add `POST /api/settings/verify-api-key` endpoint
- `backend/app/services/settings.py` — add `verify_api_key()` function
- `frontend/src/pages/Settings.tsx` — add Verify button and status display in `AIIntegrationSection`
- `frontend/src/hooks/useSettings.ts` — add `useVerifyApiKey` mutation hook

## Acceptance criteria

- "Verify" button appears next to Save in the AI Integration section
- Clicking Verify with a valid key shows a green success message
- Clicking Verify with an invalid key shows a red error message
- Clicking Verify with no key shows "No API key configured"
- The API call is minimal (max_tokens: 1) to minimize cost
- Verify button has a loading state while the check is in progress

## Tests

- Backend: verify endpoint returns valid=true with a mocked successful Anthropic call
- Backend: verify endpoint returns valid=false with a mocked AuthenticationError
- Backend: verify endpoint returns valid=false when no key is stored
- Frontend: Verify button is disabled when input is empty
- Frontend: success and error states render correctly

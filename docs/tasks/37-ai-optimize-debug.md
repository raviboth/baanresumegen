# Task 37 — Debug and verify AI optimization end-to-end

**Phase:** 30
**Status:** pending
**Blocked by:** #36
**Blocks:** —

## Problem

AI optimization doesn't work when a valid API key is entered. This task is to debug the full flow and ensure it works end-to-end.

## Investigation checklist

### 1. API key storage and retrieval

- Verify the key is being encrypted on save (`PUT /api/settings`)
- Verify the key is being decrypted correctly when read back (`GET /api/settings`)
- Check that the decrypted key matches what was entered (test via `/docs` Swagger UI)
- Verify `.secret_key` file exists at `backend/.secret_key` and has stable contents across restarts

### 2. Optimize endpoint

- Call `POST /api/optimize` directly via Swagger UI or curl with `mode: "ai"` and a real resume_id + job_description
- Check the response: does it return suggestions or an error?
- Check backend logs for error messages (authentication, JSON parsing, etc.)

### 3. Common failure points

- **Encryption mismatch**: if `.secret_key` was regenerated, old encrypted keys become unreadable. Symptom: garbled decryption or `InvalidToken` error. Fix: re-save the API key.
- **API key format**: key should start with `sk-ant-`. If the frontend is stripping/modifying it, the key won't work.
- **Anthropic SDK version**: check `pyproject.toml` for the anthropic package version. Older versions may not support newer auth formats.
- **Network**: backend needs outbound HTTPS access to `api.anthropic.com`. Docker or firewall may block it.
- **Model availability**: the hardcoded model `claude-sonnet-4-20250514` must be available on the user's API plan.
- **Response parsing**: Claude may return markdown-fenced JSON that the fence-stripping logic doesn't handle.

### 4. Frontend integration

- Verify the Job Optimizer sends `mode: "ai"` when AI Rewrite is selected
- Verify the response is parsed and suggestion cards render
- Check browser console/network tab for errors

## Files to inspect

- `backend/app/services/encryption.py` — encrypt/decrypt logic
- `backend/app/services/settings.py` — key storage/retrieval
- `backend/app/services/ai_optimizer.py` — Claude API call, prompt building, response parsing
- `backend/app/routers/optimize.py` — endpoint handler
- `frontend/src/pages/JobOptimizer.tsx` — frontend mutation call
- `frontend/src/hooks/useOptimizer.ts` — API hook

## Acceptance criteria

- AI Rewrite mode returns valid suggestions for a real resume + job description
- Suggestions render as accept/reject cards in the Job Optimizer
- Error messages are clear when the key is invalid, missing, or the API is unreachable
- The flow works both in local dev (`dev.sh`) and Docker

## Tests

- Integration test: mock Anthropic API, verify full flow from optimize endpoint to structured response
- Integration test: verify error handling for invalid key, missing key, API errors
- Existing `TestOptimization` in `test_integration.py` should pass

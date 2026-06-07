# Local AI Optimizer -- Implementation Tasks

**Design:** [2026-03-30-local-ai-optimizer-design.md](2026-03-30-local-ai-optimizer-design.md)

## Tasks

- [x] **1. Database model & migration**
  - Updated `backend/app/models/app_settings.py`: replaced `claude_api_key` with `llm_base_url`, `llm_api_key`, `llm_model`
  - Created Alembic migration `003_llm_settings.py`

- [x] **2. Backend schemas**
  - Updated `backend/app/schemas/app_settings.py`: new fields, computed properties for masked key and key_set

- [x] **3. Dependencies**
  - `pyproject.toml`: removed `anthropic>=0.42.0`, added `openai>=1.0.0`

- [x] **4. Settings service & router**
  - Updated `backend/app/services/settings.py`: new fields, `verify_llm_connection()`
  - Updated `backend/app/routers/settings.py`: renamed verify endpoint to `/api/settings/verify-llm`

- [x] **5. AI optimizer service**
  - Rewrote `backend/app/services/ai_optimizer.py`: OpenAI client, dynamic model/endpoint from settings

- [x] **6. Frontend types & hooks**
  - Updated `frontend/src/hooks/useProfiles.ts` settings type
  - Rewrote `frontend/src/hooks/useSettings.ts` with new types and verify mutation

- [x] **7. Settings UI**
  - Updated `frontend/src/pages/Settings.tsx`: preset dropdown, endpoint URL, API key, model name fields

- [x] **8. Frontend copy cleanup**
  - Replaced "Claude" references with generic "AI" / "LLM" in JobOptimizer.tsx and Settings.tsx

- [x] **9. Tests**
  - Updated `backend/tests/test_integration.py`: OpenAI mocks, new field names, new endpoint

- [x] **10. README**
  - Updated setup instructions, removed Anthropic-specific docs, documented new LLM settings

## Additional fixes

- Fixed pre-existing issue: added `Skill` export to `backend/app/models/__init__.py`
- Fixed pre-existing issue: added `skills` relationship to `backend/app/models/profile.py`

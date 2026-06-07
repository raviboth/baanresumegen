# Local AI Optimizer Design

**Date:** 2026-03-30
**Status:** Approved
**Goal:** Replace the Anthropic Claude SDK with an OpenAI-compatible client so the AI optimize feature works with local LLMs (llama.cpp, LM Studio, Ollama) and optionally cloud providers that expose the same API format.

## Motivation

- **Cost:** Avoid paying for API calls
- **Privacy:** Keep resume data entirely on-device
- **Offline use:** Work without internet

## Constraints

- Must work on Apple Silicon Mac (8GB RAM) and Linux with NVIDIA GPU (8GB VRAM)
- User already runs local LLMs via llama.cpp or similar with OpenAI-compatible API
- All configuration via Settings UI (no env vars)

---

## 1. Settings & Data Model Changes

### Database (AppSettings model)

Replace `claude_api_key` with three new fields:

- `llm_base_url` (str, default `"http://localhost:8080/v1"`) -- the OpenAI-compatible endpoint
- `llm_api_key` (str | None) -- encrypted with Fernet, optional for local models
- `llm_model` (str, default `"local-model"`) -- model name passed in requests

### Migration

Alembic migration that drops `claude_api_key` and adds the three new columns. No data migration for existing API keys -- users re-enter config in the new UI.

### Settings UI

Replace the "Claude API Key" section with:

- **Preset selector** (dropdown): "llama.cpp" / "LM Studio" / "Ollama" / "Custom" -- pre-fills URL and model
- **Endpoint URL** text input (placeholder: `http://localhost:8080/v1`)
- **API Key** input (optional, masked display)
- **Model Name** text input
- **Verify** button -- makes a minimal test call to the configured endpoint

### Backend schemas

Update `AppSettingsResponse` and `AppSettingsUpdate`:

- Remove: `claude_api_key`, `claude_api_key_set`, `claude_api_key_masked`
- Add: `llm_base_url`, `llm_api_key`, `llm_api_key_set`, `llm_api_key_masked`, `llm_model`

Same Fernet encryption for the API key, same masked display logic.

---

## 2. Backend AI Client Changes

### Dependencies

- Remove: `anthropic>=0.42.0` from `pyproject.toml`
- Add: `openai>=1.0.0`

### ai_optimizer.py

- Remove `_CLAUDE_MODEL` constant; read model from settings dynamically
- Replace `_get_claude_api_key()` with `_get_llm_config(db)` returning `(base_url, api_key, model)`
- Rewrite `_ai_optimize()` to use:

```python
client = openai.OpenAI(base_url=base_url, api_key=api_key or "unused")
response = client.chat.completions.create(
    model=model,
    messages=[{"role": "user", "content": prompt}],
    max_tokens=4096,
    temperature=0.3,
)
text = response.choices[0].message.content
```

- Error handling: `openai.AuthenticationError` (401), `openai.APIError` (502)
- JSON parsing unchanged -- strip markdown fences, `json.loads()`

### settings.py

- `verify_api_key()` becomes `verify_llm_connection()` -- sends minimal test message to configured endpoint
- Router endpoint rename: `POST /api/settings/verify-llm`

### Prompt

No changes to `_build_ai_prompt()`. The prompt is plain text requesting JSON output and works with any model.

---

## 3. Frontend Changes

### Settings.tsx

- Replace single API key input with: Endpoint URL, API Key (optional), Model Name
- Add preset dropdown that pre-fills common configs:
  - "llama.cpp" -> `http://localhost:8080/v1`
  - "LM Studio" -> `http://localhost:1234/v1`
  - "Ollama" -> `http://localhost:11434/v1`
  - "Custom" -> all fields editable
- Verify button calls `POST /api/settings/verify-llm`

### Types

Update `AppSettings` type:
- Remove: `claude_api_key`, `claude_api_key_set`, `claude_api_key_masked`
- Add: `llm_base_url`, `llm_api_key`, `llm_api_key_set`, `llm_api_key_masked`, `llm_model`

### Hooks

Update verify mutation to hit `/api/settings/verify-llm`.

### JobOptimizer.tsx

No changes needed -- already sends `mode: "ai"` and backend handles the rest.

### Copy

Update any "Claude API" references to say "AI" or "LLM" generically.

---

## 4. Testing Changes

- Mock `openai.OpenAI` instead of `anthropic.Anthropic`
- Mock response shape: `response.choices[0].message.content` instead of `response.content[0].text`
- API key verification test becomes LLM connection test
- Settings tests updated for new field names
- No new test files needed

---

## 5. File Change Summary

| Area | Files | Scope |
|------|-------|-------|
| Model/Migration | `models/app_settings.py`, new alembic migration | 3 field swap |
| Backend service | `services/ai_optimizer.py`, `services/settings.py` | Client swap, ~50 lines |
| Backend schemas | `schemas/app_settings.py` | Field renames |
| Router | `routers/settings.py` | Endpoint rename |
| Frontend | `Settings.tsx`, types, hooks | New form fields + presets |
| Tests | `test_integration.py` | Mock updates |
| Config | `pyproject.toml` | Dep swap |
| Docs | `README.md` | Update setup instructions |

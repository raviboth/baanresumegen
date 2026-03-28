# Task 29 — API key encryption

**Phase:** 22
**Status:** pending
**Blocked by:** #9
**Blocks:** —

## Description

Encrypt claude_api_key at rest in app_settings. Use Fernet symmetric encryption or similar. Key derived from a local secret file (auto-generated on first run, stored outside the DB). Decrypt on read for API calls. Frontend shows masked input with reveal toggle.

## Tests

- Encrypt/decrypt round-trip
- Key not stored in plaintext in DB
- Auto-generation of secret file

# Task 16 — Data export/import API

**Phase:** 10
**Status:** pending
**Blocked by:** #3
**Blocks:** #27

## Description

POST /api/data/export — full database export as JSON (all tables, all profiles). POST /api/data/import — import database from JSON backup. Preserves profile_id associations across all tables. For backup and portability.

## Tests

- Round-trip test (export then import produces identical DB state)
- Partial import handling

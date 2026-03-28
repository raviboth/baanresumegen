# Task 03 — Backend data models & Pydantic schemas

**Phase:** 2a
**Status:** pending
**Blocked by:** #2
**Blocks:** #4, #5, #6, #7, #8, #9, #16

## Description

Define SQLAlchemy ORM models and Pydantic request/response schemas for all 10 tables (including profiles). All data models include profile_id FK referencing profiles. Handle JSON fields (bullets, tags, links, languages, selected_experience_ids, etc.) as Python lists/dicts. Include created_at/updated_at auto-population.

## Tests

- Pydantic validation (required fields, JSON serialization/deserialization, invalid input rejection, timestamp auto-population)

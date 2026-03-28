# Task 12 — Keyword analyzer

**Phase:** 6
**Status:** pending
**Blocked by:** #4, #7
**Blocks:** #13, #14, #25

## Description

POST /api/analyze — keyword match analysis. Parse job description to extract key terms, required skills, technologies. Compare against resume's current content and full master experience bank. Return: matched keywords (green), missing keywords (red), candidate experiences/bullets from master list that could fill gaps.

## Tests

- Keyword extraction from sample job descriptions
- Matched/missing classification
- Candidate experience suggestions

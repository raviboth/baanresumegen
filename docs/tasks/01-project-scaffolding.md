# Task 01 — Project scaffolding

**Phase:** 1
**Status:** pending
**Blocked by:** —
**Blocks:** #2, #17

## Description

Set up monorepo structure with backend/ and frontend/ directories. Initialize FastAPI backend (Python, pyproject.toml, uvicorn) with CORS middleware configured for local frontend origin. Initialize React frontend (Vite, Tailwind CSS, shadcn/ui) with API client layer (React Query / TanStack Query + fetch wrapper). Configure dev scripts to run both services. Add .gitignore, basic README.

## Tests

- FastAPI backend starts without errors (`uvicorn` runs successfully)
- Vite dev server starts without errors
- Frontend can reach backend API (CORS configured correctly)
- Both services start via a single dev command
- Project directory structure matches specification

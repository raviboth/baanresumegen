# BaanResumeGen

> Built and architected with [Claude Code](https://claude.ai/claude-code) -- Anthropic's AI coding agent.

A full-stack resume generator for building targeted resumes from a personal experience bank. Select experiences, skills, and templates per job application, optimize with AI keyword analysis, and export versioned PDFs.

## Screenshots

### Dashboard
![Dashboard](docs/screenshots/dashboard-empty.png)

### Resume Builder
![Resume Builder](docs/screenshots/resume-builder.png)

### Experience Manager
![Experiences](docs/screenshots/experiences.png)

### Skills Manager
![Skills](docs/screenshots/skills.png)

### Job Optimizer
![Job Optimizer](docs/screenshots/job-optimizer.png)

### Snippet Manager
![Snippets](docs/screenshots/snippets.png)

### Template Manager
![Templates](docs/screenshots/templates.png)

### Settings
![Settings](docs/screenshots/settings.png)

## Features

- **Experience Bank** -- Store all work, education, and project entries with bullet points and tags. Cherry-pick relevant ones per resume.
- **Skill Pool & Categories** -- Global skill catalog with profile-scoped groupings (e.g. "Languages", "Cloud & DevOps") for organized display on resumes.
- **HTML/CSS Templates** -- Design resume layouts with Jinja2 templating. Four built-in templates (Classic Professional, Modern Minimal, Executive Serif, Compact Dense). No LaTeX required.
- **Resume Builder** -- Three-panel interface: experience list (left), assembled resume (center), live PDF preview (right). Drag-and-drop section reordering.
- **PDF Import** -- Upload an existing PDF resume to parse and import experiences, education, skills, and summaries into your experience bank. Rule-based parser with editable review step.
- **Job Optimizer** -- Two-step workflow: analyze keyword gaps, then get suggestions via rule-based keyword fill or AI rewrite (local LLM or any OpenAI-compatible API). Accept/reject individual suggestions and save as variants.
- **Variants** -- Save job-specific overrides (reworded bullets, layout tweaks) without changing the base resume. Side-by-side diff comparison.
- **Snippet Manager** -- Reusable Q&A answers (e.g. for cover letters or applications) linked to experiences and skills, auto-scored for relevance to job descriptions.
- **Smart PDF Export** -- SHA256 hash-based versioning prevents duplicate exports. Organized as `~/Resumes/{resume-name}/LastName, FirstName.pdf` with a `versions/` subfolder.
- **Multi-Profile** -- Switch between profiles with independent experiences, skills, and resumes. Resume header always uses live profile data.
- **Dark Mode** -- System-aware light/dark theme.
- **Data Portability** -- Bulk JSON export/import of the entire database.

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Backend | FastAPI, SQLAlchemy, SQLite, Alembic, Jinja2, WeasyPrint, pdfplumber, OpenAI SDK |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Radix UI, TanStack Query, React Router |
| Testing | pytest + httpx (backend), Playwright (frontend) |

## Docker (recommended)

The easiest way to run the app. PDF export works out of the box -- no system dependency setup needed.

```bash
docker compose up --build
```

The app is available at `http://localhost:8000`. The database is persisted in a Docker volume.

To stop:
```bash
docker compose down
```

## Local Development

### Prerequisites

- Python 3.11+
- Node.js 18+
- npm

### System dependencies (required for PDF export)

WeasyPrint needs native libraries for PDF rendering. Install these **before** the Python dependencies.

**macOS:**
```bash
brew install pango
```

**Ubuntu / Debian:**
```bash
sudo apt install libpango-1.0-0 libpangocairo-1.0-0 libgdk-pixbuf2.0-0 libffi-dev libcairo2
```

**Fedora:**
```bash
sudo dnf install pango gdk-pixbuf2 cairo
```

**Windows:**
Follow the [WeasyPrint Windows installation guide](https://doc.courtbouillon.org/weasyprint/stable/first_steps.html#windows).

## Setup

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -e ".[dev]"
alembic upgrade head
uvicorn app.main:app --reload
```

The API runs at `http://localhost:8000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

### Quick Start (both servers)

```bash
./dev.sh
```

Starts the backend and frontend in parallel. Press `Ctrl+C` to stop both.

## Project Structure

```
backend/
  app/
    main.py            # FastAPI application entry point
    database.py        # SQLite + SQLAlchemy session setup
    models/            # ORM models (profiles, experiences, skills, templates, resumes, snippets, etc.)
    routers/           # REST API endpoints
    services/          # Business logic (rendering, export, AI optimization, keyword analysis, PDF parsing)
    schemas/           # Pydantic request/response models
    templates/         # Jinja2 resume templates
  alembic/             # Database migrations
  tests/               # Backend test suite

frontend/
  src/
    pages/             # Dashboard, Experience/Skills/Template/Snippet Managers, Resume Builder, Job Optimizer, Settings
    components/        # Shared UI components (shadcn/ui based)
    hooks/             # React Query hooks for all API endpoints
    lib/               # API client, utilities
    types/             # TypeScript interfaces
```

## API Highlights

| Endpoint | Purpose |
|----------|---------|
| `GET /api/resumes` | List targeted resumes |
| `POST /api/resumes/{id}/sync-profile` | Refresh resume header from current profile |
| `POST /api/compile` | Render resume to HTML/PDF |
| `POST /api/export/{resume_id}` | Export versioned PDF to filesystem |
| `POST /api/analyze` | Extract keywords from a job description |
| `POST /api/optimize` | AI-powered or rule-based bullet rewriting |
| `GET /api/compare` | Diff base resume vs. variant |
| `POST /api/snippets/relevant` | Score snippets against a job description |
| `POST /api/import/parse` | Upload and parse a PDF resume |
| `POST /api/import/commit` | Create experiences and resume from parsed import |
| `POST /api/settings/verify-llm` | Verify configured LLM connection |
| `POST /api/data/export` | Full database export as JSON |
| `POST /api/data/import` | Restore database from JSON |

Full interactive docs available at `http://localhost:8000/docs` (Swagger UI) when the backend is running.

## AI Optimization (Optional)

The Job Optimizer offers two modes:

- **Keyword Fill** (default) -- Rule-based suggestions that append missing keywords to your bullets and summary. No LLM required.
- **AI Rewrite** -- An LLM rewrites your bullets and summary to naturally incorporate job description keywords. Requires a running local AI server (llama.cpp, LM Studio, Ollama) or any OpenAI-compatible endpoint.

To enable AI Rewrite:

1. Start a local LLM server (e.g. `llama-server -m model.gguf`, LM Studio, or Ollama)
2. Go to **Settings** in the app
3. Select your LLM preset (or enter a custom endpoint URL and model name)
4. Click **Verify** to confirm the connection works

> **Note:** The optimization features are under construction and currently not working well. AI Rewrite is untested. Keyword fill and keyword analysis need further work.

## PDF Import

Import an existing resume from a PDF file:

1. Click **Import PDF** on the Dashboard
2. Upload your PDF -- the parser extracts contact info, work history, education, and skills
3. Review and edit the parsed data (titles, companies, bullets are all editable)
4. Choose a name and template, then click **Import**

The parser handles common resume formats: date ranges, bullet points, section headers, and various company/title layouts. Fully offline -- no AI required.

## PDF Export

PDF export requires WeasyPrint and its system dependencies (see above). If the system dependencies aren't installed, the app will still work but PDF download will fail -- you can use HTML export as a fallback via the download dropdown in the Resume Builder.

## Security Notice

**This app is designed for local/personal use only.** Do not expose it to the public internet.

- **API key handling**: The optional LLM API key is encrypted at rest (Fernet) but is returned in plaintext via `GET /api/settings` and included in database exports. There is no authentication on the API -- anyone with network access to the server can read your data and API key.
- **No auth**: The API has no login, tokens, or access control. It trusts all requests from `localhost`.
- **Data exports**: JSON backups created via Settings > Export Database contain the encrypted API key. If someone has both the export file and the `backend/.secret_key` file, they can decrypt it.

If you need to run this on a shared network or server, add a reverse proxy with authentication (e.g. nginx + basic auth) in front of it.

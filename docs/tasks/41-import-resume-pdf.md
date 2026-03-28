# Task 41 — Import resume from PDF/DOCX

**Phase:** 34
**Status:** done
**Blocked by:** #19, #4, #5
**Blocks:** —

## Description

Allow users to import an existing resume from a PDF or DOCX file. The import parses the document into structured data (experiences, education, skills, summary) and creates new records under the current profile. A new targeted resume is created with all imported content selected.

The import button lives on the Dashboard next to "New Resume."

## Approach — Rule-based parsing (offline, no AI)

### Backend

#### 1. Text extraction

- **PDF**: Use `pdfplumber` (already handles tables, columns, and text positioning) to extract text with layout awareness. Fall back to `PyPDF2` for simpler PDFs.
- **DOCX**: Use `python-docx` to extract paragraphs and runs with formatting metadata (bold, font size) which helps identify section headers.
- Endpoint: `POST /api/import/parse` — accepts multipart file upload, returns extracted text + detected sections as JSON.

#### 2. Section detection

Parse the extracted text into sections using heuristics:

| Section | Detection signals |
|---------|-----------------|
| Contact/Header | First few lines, contains email/phone patterns, URLs |
| Summary/Objective | Section header matches ("Summary", "Objective", "Professional Summary", "About"), or first paragraph before any dated section |
| Work Experience | Header matches ("Experience", "Work History", "Employment"), entries have company + title + date range patterns |
| Education | Header matches ("Education", "Academic"), entries have degree keywords (B.S., M.S., MBA, Ph.D.) + institution |
| Skills | Header matches ("Skills", "Technical Skills", "Technologies"), comma/pipe-separated lists or grouped items |
| Projects | Header matches ("Projects", "Personal Projects", "Open Source") |
| Certifications | Header matches ("Certifications", "Licenses", "Awards") |

Section header detection:
- Lines that are ALL CAPS, bold (DOCX), or followed by a horizontal rule
- Lines matching known section keywords
- Short lines (< 5 words) that precede a block of content

#### 3. Experience parsing

For each entry in a work/education/project section:
- **Company + Title**: Typically on the same or adjacent lines, one bold or larger font. Use heuristics: the line with a date range likely contains company/title.
- **Date range**: Regex for patterns like `Jan 2020 - Present`, `2020-2022`, `03/2020 – 12/2022`, `2020 to Present`
- **Bullets**: Lines starting with `•`, `-`, `*`, `–`, or indented lines following the header
- **GPA**: Regex for `GPA: 3.9` or `3.9/4.0` in education entries

#### 4. Skill parsing

- Split by commas, pipes, bullets, or newlines
- Group by sub-headers if present ("Languages:", "Frameworks:", etc.)
- Match against existing skill pool entries where possible

#### 5. Response shape

```json
{
  "contact": { "name": "...", "email": "...", "phone": "...", "links": [...] },
  "summary": "...",
  "sections": [
    {
      "type": "work",
      "entries": [
        {
          "company": "...",
          "title": "...",
          "start_date": "2020-01",
          "end_date": null,
          "status": "Present",
          "bullets": ["...", "..."],
          "tags": []
        }
      ]
    },
    {
      "type": "education",
      "entries": [{ "company": "...", "title": "...", "gpa": "3.9", ... }]
    },
    {
      "type": "skills",
      "groups": [{ "category": "Languages", "items": ["Python", "Go"] }]
    }
  ],
  "raw_text": "..."
}
```

#### 6. Commit endpoint

`POST /api/import/commit` — takes the parsed (and user-reviewed) JSON, creates:
- Experience records for each work/education/project/summary entry
- Skill pool entries + skill categories
- A new targeted resume with everything selected
- Returns the new resume ID

### Frontend

#### Dashboard button

Add an "Import Resume" button (upload icon) next to "New Resume" on the Dashboard. Opens a multi-step dialog:

#### Step 1 — Upload

- File picker accepting `.pdf`, `.docx`
- Drag-and-drop zone
- Upload to `POST /api/import/parse`
- Show loading state while parsing

#### Step 2 — Review & Edit

- Show parsed results organized by section
- Each section is collapsible and editable:
  - Summary: textarea
  - Experiences: company, title, dates, bullets (add/remove/edit)
  - Education: same as experiences with GPA field
  - Skills: grouped pills with add/remove
- "Raw text" expandable panel at the bottom for reference
- User can delete entries they don't want to import

#### Step 3 — Confirm

- Resume name input (pre-filled from file name or first experience)
- Template selector
- "Import" button → calls `POST /api/import/commit`
- On success: navigate to the new resume in the Resume Builder

### Files to create

- `backend/app/services/resume_parser.py` — text extraction + section/entry parsing
- `backend/app/routers/import_resume.py` — parse and commit endpoints
- `backend/app/schemas/import_resume.py` — request/response schemas
- `frontend/src/pages/Dashboard.tsx` — add Import button
- `frontend/src/components/ImportResumeDialog.tsx` — multi-step import dialog
- `frontend/src/hooks/useImportResume.ts` — API hooks

### Dependencies to add

- `pdfplumber` — PDF text extraction with layout
- `python-docx` — DOCX paragraph extraction (optional, phase 2)

## Acceptance criteria

- PDF upload extracts text and detects sections correctly for standard single-column resumes
- Parsed experiences have company, title, date range, and bullets
- User can review and edit all parsed data before importing
- Import creates new experience records + skills + a targeted resume
- New resume opens in the Resume Builder after import
- Works without AI / API key — fully offline
- Graceful error for unparseable files (scanned images, encrypted PDFs)

## Out of scope (future)

- Multi-column resume parsing
- Scanned PDF (OCR)
- AI-assisted parsing refinement
- Deduplication against existing experiences
- DOCX support (phase 2, lower priority)

## Tests

- Parse standard single-column PDF with all sections
- Parse PDF with missing sections (no summary, no skills)
- Parse PDF with various date formats
- Commit creates correct number of experiences and skills
- Error handling for corrupt/empty/image-only PDFs

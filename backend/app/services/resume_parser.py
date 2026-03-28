"""Rule-based resume parser for PDF files.

Extracts text from a PDF, detects sections (summary, work, education, skills,
projects, certifications), and parses entries into structured data.
"""

import io
import logging
import re
from dataclasses import dataclass, field

import pdfplumber

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Section header keywords (lowercase)
# ---------------------------------------------------------------------------

_SECTION_KEYWORDS: dict[str, list[str]] = {
    "summary": [
        "summary", "professional summary", "objective", "career objective",
        "profile", "professional profile", "about", "about me", "overview",
    ],
    "work": [
        "experience", "work experience", "professional experience",
        "work history", "employment", "employment history",
        "relevant experience", "career history",
    ],
    "education": [
        "education", "academic", "academic background", "academics",
        "educational background",
    ],
    "skills": [
        "skills", "technical skills", "technologies", "tech stack",
        "core competencies", "competencies", "tools", "tools & technologies",
        "programming languages", "proficiencies",
    ],
    "project": [
        "projects", "personal projects", "side projects", "open source",
        "selected projects", "key projects",
    ],
    "certification": [
        "certifications", "certificates", "licenses", "awards",
        "honors", "awards & honors", "certifications & licenses",
    ],
}

# Flatten for quick lookup
_KEYWORD_TO_SECTION: dict[str, str] = {}
for section_type, keywords in _SECTION_KEYWORDS.items():
    for kw in keywords:
        _KEYWORD_TO_SECTION[kw] = section_type

# ---------------------------------------------------------------------------
# Date parsing
# ---------------------------------------------------------------------------

_MONTH_MAP = {
    "jan": "01", "january": "01", "feb": "02", "february": "02",
    "mar": "03", "march": "03", "apr": "04", "april": "04",
    "may": "05", "jun": "06", "june": "06",
    "jul": "07", "july": "07", "aug": "08", "august": "08",
    "sep": "09", "sept": "09", "september": "09",
    "oct": "10", "october": "10", "nov": "11", "november": "11",
    "dec": "12", "december": "12",
}

# Patterns: "Jan 2020", "January 2020", "April 2022", "01/2020", "2020-01", "Jun '20", "2020"
_MONTH_WORD = r"(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)"
_SEASON = r"(?:Spring|Summer|Fall|Winter)"
_DATE_PART = rf"(?:{_MONTH_WORD}\.?\s+\d{{4}}|{_MONTH_WORD}\.?\s+'\d{{2}}|{_SEASON}\s+\d{{4}}|\d{{1,2}}/\d{{2,4}}|\d{{4}}-\d{{2}}|\d{{4}})"
_DATE_RANGE_RE = re.compile(
    rf"({_DATE_PART})\s*(?:[-–—]+|\bto\b)\s*({_DATE_PART}|[Pp]resent|[Cc]urrent)",
    re.IGNORECASE,
)
# "Expected May 2025" or "Anticipated December 2025" or "Graduated: May 2018"
_EXPECTED_DATE_RE = re.compile(
    rf"(?:Expected|Anticipated|Graduated)[:\s]*({_MONTH_WORD}\.?\s+\d{{4}}|\d{{4}})",
    re.IGNORECASE,
)

_EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
_PHONE_RE = re.compile(r"\(?\d{3}\)?[\s.\-]*\d{3}[\s.\-]*\d{4}")
_URL_RE = re.compile(r"https?://[^\s,|]+|(?:linkedin\.com|github\.com)/[^\s,|]+", re.IGNORECASE)
_GPA_RE = re.compile(r"(?:GPA|gpa)[:\s]*(\d\.\d+)(?:/\d\.\d)?|(\d\.\d+)\s*/\s*4\.0")
_BULLET_RE = re.compile(r"^[\s]*[•●\-\*–►▪▸◆■→◦‣+]\s*")
_NUMBERED_BULLET_RE = re.compile(r"^[\s]*(?:\d+[.)]\s*|[a-z][.)]\s*|\(\d+\)\s*)")

# Pattern to split "Title at Company" or "Company | Title" etc.
_AT_SPLIT_RE = re.compile(r"\s+at\s+", re.IGNORECASE)

# Location pattern: "City, ST" or "City, State"
_LOCATION_RE = re.compile(r"^[A-Z][a-z]+(?:\s[A-Z][a-z]+)?,\s*[A-Z]{2}$")


def _normalize_date(raw: str) -> str | None:
    """Convert a date string to YYYY-MM format."""
    raw = raw.strip().rstrip(".")
    # "2020-01" (ISO-ish)
    m = re.match(r"^(\d{4})-(\d{2})$", raw)
    if m:
        return f"{m.group(1)}-{m.group(2)}"
    # "01/2020" or "1/2020"
    m = re.match(r"(\d{1,2})/(\d{4})", raw)
    if m:
        return f"{m.group(2)}-{int(m.group(1)):02d}"
    # "01/20" or "6/20" (two-digit year)
    m = re.match(r"(\d{1,2})/(\d{2})$", raw)
    if m:
        year = int(m.group(2))
        year = year + 2000 if year < 50 else year + 1900
        return f"{year}-{int(m.group(1)):02d}"
    # "Jan 2020" / "January 2020" / "April 2022"
    m = re.match(r"([A-Za-z]+)\.?\s+(\d{4})", raw)
    if m:
        month = _MONTH_MAP.get(m.group(1).lower()[:3])
        if month:
            return f"{m.group(2)}-{month}"
    # "Jun '20" (abbreviated year)
    m = re.match(r"([A-Za-z]+)\.?\s+'(\d{2})$", raw)
    if m:
        month = _MONTH_MAP.get(m.group(1).lower()[:3])
        if month:
            year = int(m.group(2))
            year = year + 2000 if year < 50 else year + 1900
            return f"{year}-{month}"
    # Season: "Spring 2020", "Fall 2021"
    m = re.match(r"(Spring|Summer|Fall|Winter)\s+(\d{4})", raw, re.IGNORECASE)
    if m:
        season_map = {"spring": "03", "summer": "06", "fall": "09", "winter": "01"}
        month = season_map.get(m.group(1).lower(), "01")
        return f"{m.group(2)}-{month}"
    # "2020" alone
    m = re.match(r"^(\d{4})$", raw)
    if m:
        return f"{m.group(1)}-01"
    return None


def _is_present(raw: str) -> bool:
    return raw.strip().lower() in ("present", "current")


# ---------------------------------------------------------------------------
# Data classes
# ---------------------------------------------------------------------------

@dataclass
class ParsedContact:
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    links: list[dict] = field(default_factory=list)


@dataclass
class ParsedEntry:
    company: str = ""
    title: str = ""
    start_date: str | None = None
    end_date: str | None = None
    status: str | None = None
    gpa: str | None = None
    bullets: list[str] = field(default_factory=list)
    section_type: str = "work"


@dataclass
class ParsedSkillGroup:
    category: str = ""
    items: list[str] = field(default_factory=list)


@dataclass
class ParsedResume:
    contact: ParsedContact = field(default_factory=ParsedContact)
    summary: str = ""
    entries: list[ParsedEntry] = field(default_factory=list)
    skill_groups: list[ParsedSkillGroup] = field(default_factory=list)
    raw_text: str = ""


# ---------------------------------------------------------------------------
# Core parser
# ---------------------------------------------------------------------------

def _is_section_header(line: str) -> str | None:
    """Check if a line is a section header. Returns the section type or None."""
    cleaned = line.strip().rstrip(":").strip()
    if not cleaned or len(cleaned) > 80:
        return None
    lookup = cleaned.lower()

    # Exact match
    if lookup in _KEYWORD_TO_SECTION:
        return _KEYWORD_TO_SECTION[lookup]

    # Partial match: check if any keyword is contained in the line
    # e.g. "PROFESSIONAL EXPERIENCE & ACHIEVEMENTS" contains "professional experience"
    if len(cleaned.split()) <= 8:
        for kw, section in _KEYWORD_TO_SECTION.items():
            if kw in lookup:
                return section

    return None


def _extract_contact(lines: list[str]) -> tuple[ParsedContact, int]:
    """Extract contact info from the first few lines. Returns contact + number of lines consumed."""
    contact = ParsedContact()
    consumed = 0

    header_lines = lines[:min(8, len(lines))]
    for i, line in enumerate(header_lines):
        stripped = line.strip()
        if not stripped:
            continue

        # Stop if we hit a section header
        if _is_section_header(stripped):
            break

        # Email
        email_match = _EMAIL_RE.search(stripped)
        if email_match and not contact.email:
            contact.email = email_match.group()

        # Phone
        phone_match = _PHONE_RE.search(stripped)
        if phone_match and not contact.phone:
            contact.phone = phone_match.group()

        # URLs
        for url_match in _URL_RE.finditer(stripped):
            url = url_match.group()
            if not url.startswith("http"):
                url = "https://" + url
            label = "LinkedIn" if "linkedin" in url.lower() else "GitHub" if "github" in url.lower() else "Website"
            contact.links.append({"label": label, "url": url})

        # Name: first non-empty line that isn't email/phone/url only
        if (
            contact.name is None
            and not email_match
            and not phone_match
            and not _URL_RE.search(stripped)
            and len(stripped.split()) <= 5
            and not any(c.isdigit() for c in stripped[:3])
        ):
            contact.name = stripped

        consumed = i + 1

    return contact, consumed


def _is_bullet_line(line: str) -> bool:
    """Check if a line starts with a bullet marker."""
    return bool(_BULLET_RE.match(line) or _NUMBERED_BULLET_RE.match(line))


def _strip_bullet(line: str) -> str:
    """Remove bullet marker from the start of a line."""
    result = _BULLET_RE.sub("", line)
    result = _NUMBERED_BULLET_RE.sub("", result)
    return result.strip()


def _split_title_company(text: str, section_type: str = "work") -> tuple[str, str]:
    """Split a text like 'Title at Company' or 'Company | Title' into (title, company).

    Handles patterns:
      - "Software Engineer at Acme Corp"
      - "Acme Corp | Software Engineer"
      - "Acme Corp – Software Engineer"
    For education:
      - "MBA (Business Process Improvement) M.I.U., Fairfield, IA"
      - "B.S. Computer Science, State University"
    """
    # Try "Title at Company" first
    at_match = _AT_SPLIT_RE.search(text)
    if at_match:
        title = text[:at_match.start()].strip()
        company = text[at_match.end():].strip()
        return title, company

    # Try pipe/dash separator
    parts = re.split(r"\s*[|–—]\s*", text, maxsplit=1)
    if len(parts) == 2:
        return parts[0].strip(), parts[1].strip()

    # For education: split on comma — degree first, then institution
    if section_type == "education":
        # Handle "Degree Institution, Location" — split on last comma before location-like text
        # Or "Degree, Institution, Location"
        comma_parts = text.split(",")
        if len(comma_parts) >= 2:
            # Try to find where the degree ends and institution begins
            # Heuristic: first part is likely the degree
            title = comma_parts[0].strip()
            company = ", ".join(p.strip() for p in comma_parts[1:]).strip()
            return title, company

    return text.strip(), ""


def _merge_wrapped_bullets(lines: list[str]) -> list[str]:
    """Merge multi-line bullets where continuation lines don't start with a bullet marker.

    Input like:
        ● Architected a full stack booking platform and owned key features using HTML, CSS,
        React.js and Next.js resulting in a scalable system.
        ● Designed and managed AWS microservices using Node.js GraphQL

    Becomes:
        ["Architected a full stack booking platform...React.js and Next.js resulting in a scalable system.",
         "Designed and managed AWS microservices using Node.js GraphQL"]
    """
    merged: list[str] = []
    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue
        if _is_bullet_line(stripped):
            merged.append(_strip_bullet(stripped))
        elif merged:
            # Continuation of previous bullet — append to it
            merged[-1] = merged[-1].rstrip() + " " + stripped
        else:
            # Non-bullet before any bullet — treat as standalone text
            merged.append(stripped)
    return merged


def _parse_experience_block(lines: list[str], section_type: str) -> list[ParsedEntry]:
    """Parse a block of lines into experience entries."""
    entries: list[ParsedEntry] = []
    current: ParsedEntry | None = None
    pending_lines: list[str] = []  # lines to process as bullets for current entry

    def flush_pending():
        """Merge and assign pending bullet lines to current entry."""
        nonlocal pending_lines
        if current is not None and pending_lines:
            current.bullets = _merge_wrapped_bullets(pending_lines)
        pending_lines = []

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue

        # Check for date range — signals a new entry header
        date_match = _DATE_RANGE_RE.search(stripped)
        if date_match:
            # Flush previous entry
            flush_pending()
            if current:
                entries.append(current)

            current = ParsedEntry(section_type=section_type)
            current.start_date = _normalize_date(date_match.group(1))
            if _is_present(date_match.group(2)):
                current.status = "Current"
            else:
                current.end_date = _normalize_date(date_match.group(2))

            # Extract title/company from the non-date portion
            text_without_date = _DATE_RANGE_RE.sub("", stripped).strip().strip("|–—-,").strip()
            if text_without_date:
                title, company = _split_title_company(text_without_date, section_type)
                current.title = title
                current.company = company

            # Check for GPA in education
            if section_type == "education":
                gpa_match = _GPA_RE.search(stripped)
                if gpa_match:
                    current.gpa = gpa_match.group(1) or gpa_match.group(2)

            continue

        # If no current entry yet and line has no bullet, it might be a title/company header without dates
        if current is None and not _is_bullet_line(stripped):
            current = ParsedEntry(section_type=section_type)

            # Extract and remove "Status - X" if present
            status_inline = re.search(r"\bStatus\s*[-–:]\s*(\w+)", stripped, re.IGNORECASE)
            clean_line = stripped
            if status_inline:
                current.status = status_inline.group(1).strip()
                clean_line = stripped[:status_inline.start()].strip().rstrip(",").strip()

            title, company = _split_title_company(clean_line, section_type)
            current.title = title
            current.company = company

            # Check for GPA
            if section_type == "education":
                gpa_match = _GPA_RE.search(stripped)
                if gpa_match:
                    current.gpa = gpa_match.group(1) or gpa_match.group(2)
            continue

        if current is None:
            continue

        # Check for "Expected/Anticipated/Graduated: Date" lines
        expected_match = _EXPECTED_DATE_RE.search(stripped)
        if expected_match:
            date = _normalize_date(expected_match.group(1))
            if date:
                current.end_date = date
            if "graduat" in stripped.lower():
                current.status = "Graduated"
            continue

        # Check for Status line in education (e.g. "Status - Graduated")
        if section_type == "education":
            status_match = re.match(r"(?:Status\s*[-–:]\s*)(.+)", stripped, re.IGNORECASE)
            if status_match:
                current.status = status_match.group(1).strip()
                continue
            gpa_match = _GPA_RE.search(stripped)
            if gpa_match:
                current.gpa = gpa_match.group(1) or gpa_match.group(2)
                if len(stripped) < 30:
                    continue

        # Non-bullet line right after header (no bullets yet) — likely company/title continuation or location
        if not pending_lines and not _is_bullet_line(stripped):
            # Skip pure location lines like "San Francisco, CA"
            if _LOCATION_RE.match(stripped):
                continue
            # If we have a title but no company, this line might be the company
            if current.title and not current.company:
                current.company = stripped
                continue
            # If we have neither, treat as title
            if not current.title:
                current.title = stripped
                continue

        # Accumulate bullet and continuation lines
        pending_lines.append(stripped)

    # Flush last entry
    flush_pending()
    if current:
        entries.append(current)

    return entries


def _parse_skills_block(lines: list[str]) -> list[ParsedSkillGroup]:
    """Parse a skills section into groups."""
    groups: list[ParsedSkillGroup] = []
    current_category = "General"
    current_items: list[str] = []

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue

        # Check for sub-category header like "Languages:" or "Frameworks:"
        colon_match = re.match(r"^([A-Za-z\s&/]+):\s*(.*)$", stripped)
        if colon_match:
            if current_items:
                groups.append(ParsedSkillGroup(category=current_category, items=current_items))
                current_items = []
            current_category = colon_match.group(1).strip()
            remainder = colon_match.group(2).strip()
            if remainder:
                current_items.extend(_split_skills(remainder))
            continue

        current_items.extend(_split_skills(stripped))

    if current_items:
        groups.append(ParsedSkillGroup(category=current_category, items=current_items))

    return groups


def _split_skills(text: str) -> list[str]:
    """Split a skills string into individual items.

    Handles comma, pipe, semicolon, bullet, and slash separators.
    Preserves parenthetical content like "AWS (EC2, S3, Lambda)" as one item.
    """
    # First, protect parenthetical groups by replacing inner commas
    protected = re.sub(r"\([^)]*\)", lambda m: m.group().replace(",", "\x00"), text)
    # Split on comma, pipe, semicolon, bullet, or " / " (spaces required to preserve CI/CD, TCP/IP)
    items = re.split(r"[,|;•●·]\s*|\s+/\s+", protected)
    result = []
    for item in items:
        # Restore protected commas
        cleaned = item.replace("\x00", ",").strip().strip("-•●* ").strip()
        if cleaned and len(cleaned) < 60:
            result.append(cleaned)
    return result


def _parse_summary_block(lines: list[str]) -> str:
    """Join summary lines into a paragraph."""
    parts = []
    for line in lines:
        stripped = line.strip()
        if stripped:
            parts.append(stripped)
    return " ".join(parts)


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------

def parse_pdf(file_bytes: bytes) -> ParsedResume:
    """Parse a PDF file into structured resume data."""
    result = ParsedResume()

    try:
        pdf = pdfplumber.open(io.BytesIO(file_bytes))
    except Exception as exc:
        logger.error("Failed to open PDF: %s", exc)
        raise ValueError(f"Could not open PDF: {exc}") from exc

    # Extract all text
    all_lines: list[str] = []
    with pdf:
        for page in pdf.pages:
            text = page.extract_text()
            if text:
                all_lines.extend(text.split("\n"))

    if not all_lines:
        raise ValueError("No text found in PDF. The file may be scanned or image-based.")

    result.raw_text = "\n".join(all_lines)

    # 1. Extract contact info from header
    contact, consumed = _extract_contact(all_lines)
    result.contact = contact

    # 2. Split remaining lines into sections
    remaining = all_lines[consumed:]
    sections: list[tuple[str, list[str]]] = []
    current_section: str | None = None
    current_lines: list[str] = []

    for line in remaining:
        section_type = _is_section_header(line)
        if section_type:
            if current_section is not None:
                sections.append((current_section, current_lines))
            elif current_lines:
                sections.append(("summary", current_lines))
            current_section = section_type
            current_lines = []
        else:
            current_lines.append(line)

    if current_section is not None:
        sections.append((current_section, current_lines))
    elif current_lines:
        sections.append(("summary", current_lines))

    # 3. Parse each section
    for section_type, lines in sections:
        if section_type == "summary":
            result.summary = _parse_summary_block(lines)
        elif section_type == "skills":
            result.skill_groups = _parse_skills_block(lines)
        elif section_type in ("work", "education", "project", "certification"):
            entries = _parse_experience_block(lines, section_type)
            result.entries.extend(entries)

    return result


def parsed_resume_to_dict(parsed: ParsedResume) -> dict:
    """Convert a ParsedResume to a JSON-serializable dict."""
    return {
        "contact": {
            "name": parsed.contact.name,
            "email": parsed.contact.email,
            "phone": parsed.contact.phone,
            "links": parsed.contact.links,
        },
        "summary": parsed.summary,
        "entries": [
            {
                "company": e.company,
                "title": e.title,
                "start_date": e.start_date,
                "end_date": e.end_date,
                "status": e.status,
                "gpa": e.gpa,
                "bullets": e.bullets,
                "section_type": e.section_type,
            }
            for e in parsed.entries
        ],
        "skill_groups": [
            {"category": g.category, "items": g.items}
            for g in parsed.skill_groups
        ],
        "raw_text": parsed.raw_text,
    }

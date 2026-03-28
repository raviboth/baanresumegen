"""Keyword analysis engine for matching job descriptions against resume content."""

import re
from collections.abc import Sequence

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.experience import Experience
from app.models.skill_category import SkillCategory
from app.models.skill_pool import SkillPool
from app.models.targeted_resume import TargetedResume
from app.models.variant import Variant
from app.services.common import get_active_profile_id

# ---------------------------------------------------------------------------
# Stop words -- common English words that carry no keyword signal
# ---------------------------------------------------------------------------
STOP_WORDS: set[str] = {
    "a", "about", "above", "after", "again", "against", "all", "am", "an",
    "and", "any", "are", "aren't", "as", "at", "be", "because", "been",
    "before", "being", "below", "between", "both", "but", "by", "can",
    "can't", "cannot", "could", "couldn't", "did", "didn't", "do", "does",
    "doesn't", "doing", "don't", "down", "during", "each", "few", "for",
    "from", "further", "get", "got", "had", "hadn't", "has", "hasn't",
    "have", "haven't", "having", "he", "her", "here", "hers", "herself",
    "him", "himself", "his", "how", "i", "if", "in", "into", "is", "isn't",
    "it", "it's", "its", "itself", "just", "let", "let's", "like", "me",
    "more", "most", "mustn't", "my", "myself", "no", "nor", "not", "of",
    "off", "on", "once", "only", "or", "other", "ought", "our", "ours",
    "ourselves", "out", "over", "own", "per", "same", "shan't", "she",
    "should", "shouldn't", "so", "some", "such", "than", "that", "the",
    "their", "theirs", "them", "themselves", "then", "there", "these",
    "they", "this", "those", "through", "to", "too", "under", "until", "up",
    "upon", "us", "very", "was", "wasn't", "we", "were", "weren't", "what",
    "when", "where", "which", "while", "who", "whom", "why", "will", "with",
    "won't", "would", "wouldn't", "you", "your", "yours", "yourself",
    "yourselves",
    # Resume/job-posting filler words
    "experience", "work", "working", "ability", "able", "also", "using",
    "used", "use", "including", "include", "includes", "etc", "e.g",
    "required", "preferred", "must", "strong", "proven", "looking",
    "seeking", "role", "position", "job", "candidate", "ideal", "team",
    "years", "year", "responsibilities", "requirements", "qualifications",
    "skills", "knowledge", "understanding", "familiarity", "proficiency",
    "proficient", "excellent", "good", "great", "well", "ensure", "develop",
    "developing", "developed", "create", "creating", "created", "manage",
    "managing", "managed", "support", "supporting", "supported", "provide",
    "providing", "provided", "maintain", "maintaining", "maintained",
    "build", "building", "built", "implement", "implementing", "implemented",
    "new", "across", "within", "will", "need", "needs", "help",
}

# Technology terms and multi-word phrases that should be kept intact
# (lowercased). This is intentionally a curated but non-exhaustive set;
# the n-gram extraction logic below catches many more automatically.
TECH_TERMS: set[str] = {
    # Cloud & infra
    "amazon web services", "aws", "google cloud", "google cloud platform",
    "gcp", "microsoft azure", "azure", "cloud computing",
    # Containers & orchestration
    "docker", "kubernetes", "k8s", "openshift", "docker compose",
    "helm", "istio", "service mesh",
    # CI/CD
    "ci/cd", "ci cd", "continuous integration", "continuous delivery",
    "continuous deployment", "github actions", "gitlab ci", "jenkins",
    "circleci", "travis ci", "argo cd", "argocd",
    # IaC
    "terraform", "pulumi", "cloudformation", "ansible", "chef", "puppet",
    "infrastructure as code",
    # Languages
    "python", "javascript", "typescript", "java", "go", "golang", "rust",
    "c++", "c#", "ruby", "scala", "kotlin", "swift", "objective-c",
    "php", "perl", "r", "matlab", "lua", "elixir", "haskell", "clojure",
    "sql", "nosql", "html", "css",
    # Frameworks & libraries
    "react", "react.js", "reactjs", "next.js", "nextjs", "angular",
    "vue", "vue.js", "vuejs", "svelte", "node.js", "nodejs", "express",
    "express.js", "fastapi", "flask", "django", "spring boot", "spring",
    "rails", "ruby on rails", ".net", "asp.net", "gin", "fiber",
    "tailwind", "tailwind css", "bootstrap",
    # Data & ML
    "machine learning", "deep learning", "artificial intelligence", "ai",
    "ml", "nlp", "natural language processing", "computer vision",
    "data science", "data engineering", "data pipeline", "data pipelines",
    "big data", "etl", "elt", "apache spark", "spark", "hadoop",
    "tensorflow", "pytorch", "scikit-learn", "pandas", "numpy",
    "large language model", "large language models", "llm", "llms",
    "generative ai", "gen ai",
    # Databases
    "postgresql", "postgres", "mysql", "mariadb", "sql server",
    "oracle", "mongodb", "dynamodb", "cassandra", "redis",
    "elasticsearch", "opensearch", "neo4j", "sqlite", "cockroachdb",
    "supabase", "firebase", "firestore",
    # Messaging & streaming
    "kafka", "rabbitmq", "apache kafka", "amazon sqs", "sqs",
    "amazon sns", "sns", "pub/sub", "pubsub", "event driven",
    "event-driven", "message queue", "message queues",
    # Observability
    "prometheus", "grafana", "datadog", "new relic", "splunk",
    "elastic stack", "elk stack", "opentelemetry", "jaeger",
    # Architecture / patterns
    "microservices", "distributed systems", "event sourcing", "cqrs",
    "domain driven design", "domain-driven design", "rest", "restful",
    "graphql", "grpc", "api design", "system design",
    "serverless", "lambda", "cloud functions",
    # DevOps / SRE
    "devops", "sre", "site reliability", "site reliability engineering",
    "linux", "unix", "bash", "shell scripting",
    # Security
    "oauth", "oauth2", "jwt", "saml", "sso", "single sign-on",
    "rbac", "role-based access control", "zero trust",
    # Agile / process
    "agile", "scrum", "kanban", "jira", "confluence",
    # Version control
    "git", "github", "gitlab", "bitbucket",
    # Soft skills
    "leadership", "communication", "collaboration", "mentoring",
    "problem solving", "problem-solving", "critical thinking",
    "cross-functional", "stakeholder management", "project management",
    "technical writing", "public speaking", "time management",
}

# Pre-sort tech terms longest-first so greedy matching works
_TECH_TERMS_SORTED: list[str] = sorted(TECH_TERMS, key=len, reverse=True)

# Compile patterns for tech term matching (word-boundary aware)
_TECH_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    (term, re.compile(r"(?<!\w)" + re.escape(term) + r"(?!\w)", re.IGNORECASE))
    for term in _TECH_TERMS_SORTED
]


# ---------------------------------------------------------------------------
# Pure keyword extraction (no DB)
# ---------------------------------------------------------------------------

def _tokenize(text: str) -> list[str]:
    """Split text into lowercase alphanumeric tokens (preserves / and .)."""
    # Replace common punctuation with spaces, keep slashes and dots for terms
    # like CI/CD and Node.js
    cleaned = re.sub(r"[,;:()\[\]{}\"""''!?]", " ", text)
    return cleaned.lower().split()


def _generate_ngrams(tokens: list[str], n: int) -> list[str]:
    """Generate n-grams from a token list."""
    return [" ".join(tokens[i : i + n]) for i in range(len(tokens) - n + 1)]


def extract_keywords(text: str) -> list[str]:
    """Extract meaningful keywords from a job description or similar text.

    Returns a deduplicated list of lowercase keyword strings. This is a pure
    function -- it needs no database access.
    """
    if not text or not text.strip():
        return []

    text_lower = text.lower()
    found: dict[str, None] = {}  # ordered set via dict keys

    # 1. Match known tech / multi-word terms first
    consumed_spans: list[tuple[int, int]] = []
    for term, pattern in _TECH_PATTERNS:
        for match in pattern.finditer(text_lower):
            start, end = match.span()
            # Skip if this span overlaps with an already-consumed longer term
            if any(s <= start < e or s < end <= e for s, e in consumed_spans):
                continue
            consumed_spans.append((start, end))
            if term not in found:
                found[term] = None

    # 2. Tokenize and extract single-word keywords
    tokens = _tokenize(text)
    for token in tokens:
        # Strip trailing dots/slashes for cleaner single words
        clean = token.strip("./")
        if not clean or len(clean) < 2:
            continue
        if clean in STOP_WORDS:
            continue
        # Skip pure numbers (like "3" or "5+")
        if re.fullmatch(r"\d+\+?", clean):
            continue
        if clean not in found:
            found[clean] = None

    # 3. Extract bigrams and trigrams that are NOT already covered by tech terms
    for n in (2, 3):
        for ngram in _generate_ngrams(tokens, n):
            ngram_clean = ngram.strip()
            if ngram_clean in found:
                continue
            # Only keep n-grams where every token is non-stop
            parts = ngram_clean.split()
            if all(p.strip("./") not in STOP_WORDS and len(p) > 1 for p in parts):
                # Check if this n-gram appears as a known tech term
                if ngram_clean in TECH_TERMS:
                    if ngram_clean not in found:
                        found[ngram_clean] = None

    return list(found)


# ---------------------------------------------------------------------------
# Full analysis (requires DB)
# ---------------------------------------------------------------------------

def _collect_resume_text(
    db: Session,
    resume: TargetedResume,
    variant: Variant | None,
) -> str:
    """Build a single text blob from the resume's selected content.

    Includes experiences (titles, companies, bullets, tags), skills, and
    summary. If a variant is provided its overrides are applied.
    """
    parts: list[str] = []

    # Selected experience IDs (variant may override)
    experience_ids: list[int] = list(resume.selected_experience_ids or [])
    if variant and variant.overrides and "selected_experience_ids" in variant.overrides:
        experience_ids = list(variant.overrides["selected_experience_ids"])

    # Summary from summary experiences (or variant override)
    summary = ""
    if variant and variant.overrides and "summary" in variant.overrides:
        summary = variant.overrides["summary"]
    if summary:
        parts.append(summary)

    if experience_ids:
        experiences: Sequence[Experience] = (
            db.query(Experience)
            .filter(Experience.id.in_(experience_ids))
            .all()
        )
        for exp in experiences:
            if exp.section_type == "summary":
                # Summary experiences contribute their bullets as summary text
                if not summary and exp.bullets:
                    parts.extend(exp.bullets)
                continue
            parts.append(exp.title)
            parts.append(exp.company)
            if exp.tags:
                parts.extend(exp.tags)
            if exp.bullets:
                parts.extend(exp.bullets)

    # Selected skill IDs (variant may override)
    skill_ids: list[int] = list(resume.selected_skill_ids or [])
    if variant and variant.overrides and "selected_skill_ids" in variant.overrides:
        skill_ids = list(variant.overrides["selected_skill_ids"])

    if skill_ids:
        cats: Sequence[SkillCategory] = (
            db.query(SkillCategory).filter(SkillCategory.id.in_(skill_ids)).all()
        )
        all_pool_ids: set[int] = set()
        for cat in cats:
            parts.append(cat.display_title)
            if cat.skill_ids:
                all_pool_ids.update(cat.skill_ids)
        if all_pool_ids:
            pool_skills = db.query(SkillPool).filter(SkillPool.id.in_(all_pool_ids)).all()
            for ps in pool_skills:
                parts.append(ps.name)

    return "\n".join(parts)


def _find_candidate_experiences(
    db: Session,
    profile_id: int,
    missing_keywords: list[str],
    selected_ids: set[int],
) -> list[dict]:
    """For each missing keyword, find experiences from the master bank that
    contain it (excluding already-selected ones)."""

    all_experiences: Sequence[Experience] = (
        db.query(Experience)
        .filter(Experience.profile_id == profile_id)
        .all()
    )

    suggestions: list[dict] = []

    for keyword in missing_keywords:
        candidates: list[dict] = []
        kw_lower = keyword.lower()

        for exp in all_experiences:
            if exp.id in selected_ids:
                continue

            matching_bullets: list[str] = []

            # Search in bullets
            if exp.bullets:
                for bullet in exp.bullets:
                    if kw_lower in bullet.lower():
                        matching_bullets.append(bullet)

            # Also check title, company, tags
            text_parts = [exp.title, exp.company]
            if exp.tags:
                text_parts.extend(exp.tags)
            combined = " ".join(text_parts).lower()

            if matching_bullets or kw_lower in combined:
                candidates.append(
                    {
                        "experience_id": exp.id,
                        "company": exp.company,
                        "title": exp.title,
                        "matching_bullets": matching_bullets,
                    }
                )

        if candidates:
            suggestions.append(
                {
                    "keyword": keyword,
                    "candidate_experiences": candidates,
                }
            )

    return suggestions


def analyze_keywords(
    db: Session,
    resume_id: int,
    variant_id: int | None = None,
    job_description: str = "",
) -> dict:
    """Run a full keyword analysis of *job_description* against the resume.

    Returns a dict with ``matched``, ``missing``, ``match_score``, and
    ``suggestions`` keys.
    """
    # --- Load resume ---
    resume: TargetedResume | None = (
        db.query(TargetedResume)
        .filter(TargetedResume.id == resume_id)
        .first()
    )
    if resume is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Targeted resume {resume_id} not found.",
        )

    # --- Optionally load variant ---
    variant: Variant | None = None
    if variant_id is not None:
        variant = (
            db.query(Variant)
            .filter(Variant.id == variant_id, Variant.targeted_resume_id == resume_id)
            .first()
        )
        if variant is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Variant {variant_id} not found for resume {resume_id}.",
            )

    # --- Extract keywords from job description ---
    keywords = extract_keywords(job_description)
    if not keywords:
        return {
            "matched": [],
            "missing": [],
            "match_score": 0.0,
            "suggestions": [],
        }

    # --- Build resume text blob ---
    resume_text = _collect_resume_text(db, resume, variant).lower()

    # --- Compare ---
    matched: list[str] = []
    missing: list[str] = []

    for kw in keywords:
        if kw in resume_text:
            matched.append(kw)
        else:
            missing.append(kw)

    total = len(keywords)
    match_score = round(len(matched) / total, 2) if total else 0.0

    # --- Determine selected experience IDs for exclusion ---
    selected_exp_ids: set[int] = set(resume.selected_experience_ids or [])
    if variant and variant.overrides and "selected_experience_ids" in variant.overrides:
        selected_exp_ids = set(variant.overrides["selected_experience_ids"])

    # --- Suggestions for missing keywords ---
    profile_id = resume.profile_id
    suggestions = _find_candidate_experiences(db, profile_id, missing, selected_exp_ids)

    return {
        "matched": matched,
        "missing": missing,
        "match_score": match_score,
        "suggestions": suggestions,
    }

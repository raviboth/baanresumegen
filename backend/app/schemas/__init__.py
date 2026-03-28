"""Pydantic request/response schemas for BaanResumeGen."""

from app.schemas.common import (
    LanguageItem,
    LinkItem,
    ListResponse,
    PaginatedResponse,
)

from app.schemas.profile import (
    ProfileBase,
    ProfileCreate,
    ProfileResponse,
    ProfileUpdate,
)

from app.schemas.experience import (
    ExperienceBase,
    ExperienceCreate,
    ExperienceResponse,
    ExperienceUpdate,
)

from app.schemas.skill import (
    SkillBase,
    SkillCreate,
    SkillResponse,
    SkillUpdate,
)

from app.schemas.template import (
    TemplateBase,
    TemplateCreate,
    TemplateResponse,
    TemplateSummary,
    TemplateUpdate,
)

from app.schemas.targeted_resume import (
    TargetedResumeBase,
    TargetedResumeCreate,
    TargetedResumeDetailResponse,
    TargetedResumeResponse,
    TargetedResumeUpdate,
)

from app.schemas.variant import (
    VariantBase,
    VariantCreate,
    VariantResponse,
    VariantUpdate,
)

from app.schemas.snippet_category import (
    SnippetCategoryBase,
    SnippetCategoryCreate,
    SnippetCategoryResponse,
    SnippetCategoryUpdate,
)

from app.schemas.snippet import (
    SnippetBase,
    SnippetCreate,
    SnippetDetailResponse,
    SnippetResponse,
    SnippetUpdate,
)

from app.schemas.app_settings import (
    AppSettingsResponse,
    AppSettingsUpdate,
)

from app.schemas.compare import (
    BulletDiff,
    CompareResponse,
)

from app.schemas.analyze import (
    AnalyzeRequest,
    AnalyzeResponse,
    CandidateExperience,
    KeywordMatch,
)

from app.schemas.relevance import (
    RelevanceRequest,
    RelevanceResponse,
    RelevantSnippet,
)

from app.schemas.optimize import (
    BulletSuggestion,
    OptimizeRequest,
    OptimizeResponse,
    TextSuggestion,
)

__all__ = [
    # Common
    "LanguageItem",
    "LinkItem",
    "ListResponse",
    "PaginatedResponse",
    # Profile
    "ProfileBase",
    "ProfileCreate",
    "ProfileUpdate",
    "ProfileResponse",
    # Experience
    "ExperienceBase",
    "ExperienceCreate",
    "ExperienceUpdate",
    "ExperienceResponse",
    # Skill
    "SkillBase",
    "SkillCreate",
    "SkillUpdate",
    "SkillResponse",
    # Template
    "TemplateBase",
    "TemplateCreate",
    "TemplateUpdate",
    "TemplateResponse",
    "TemplateSummary",
    # TargetedResume
    "TargetedResumeBase",
    "TargetedResumeCreate",
    "TargetedResumeDetailResponse",
    "TargetedResumeUpdate",
    "TargetedResumeResponse",
    # Variant
    "VariantBase",
    "VariantCreate",
    "VariantUpdate",
    "VariantResponse",
    # SnippetCategory
    "SnippetCategoryBase",
    "SnippetCategoryCreate",
    "SnippetCategoryUpdate",
    "SnippetCategoryResponse",
    # Snippet
    "SnippetBase",
    "SnippetCreate",
    "SnippetDetailResponse",
    "SnippetUpdate",
    "SnippetResponse",
    # AppSettings
    "AppSettingsUpdate",
    "AppSettingsResponse",
    # Compare
    "BulletDiff",
    "CompareResponse",
    # Analyze
    "AnalyzeRequest",
    "AnalyzeResponse",
    "CandidateExperience",
    "KeywordMatch",
    # Relevance
    "RelevanceRequest",
    "RelevanceResponse",
    "RelevantSnippet",
    # Optimize
    "BulletSuggestion",
    "OptimizeRequest",
    "OptimizeResponse",
    "TextSuggestion",
]

/** Response from POST /api/analyze — keyword analysis of a resume against a job description. */
export interface AnalyzeResponse {
  matched: string[];
  missing: string[];
  match_score: number;
  suggestions: KeywordMatch[];
}

/** A single keyword from the JD with candidate experience bullets that could address it. */
export interface KeywordMatch {
  keyword: string;
  candidate_experiences: CandidateExperience[];
}

/** An experience entry that partially matches a keyword, with its relevant bullets. */
export interface CandidateExperience {
  experience_id: number;
  company: string;
  title: string;
  matching_bullets: string[];
}

/** Response from POST /api/optimize — AI-generated bullet and summary suggestions. */
export interface OptimizeResponse {
  mode: string;
  bullet_suggestions: BulletSuggestion[];
  summary_suggestion: TextSuggestion | null;
  snippet_suggestion: TextSuggestion | null;
}

/** A single bullet-point rewrite suggestion. */
export interface BulletSuggestion {
  experience_id: number;
  bullet_index: number;
  original: string;
  suggested: string;
}

/** A text block rewrite (summary or snippet). */
export interface TextSuggestion {
  original: string | null;
  suggested: string;
}

/** A snippet scored for relevance against a job description. */
export interface RelevantSnippet {
  snippet_id: number;
  title: string;
  content: string;
  tags: string[];
  category_name: string;
  match_score: number;
  matched_keywords: string[];
}

/** Payload sent to POST /api/analyze. */
export interface AnalyzePayload {
  resume_id: number;
  job_description: string;
}

/** Payload sent to POST /api/optimize. */
export interface OptimizePayload {
  resume_id: number;
  job_description: string;
  mode: "keyword" | "ai";
  snippet_id?: number;
}

/** Payload sent to POST /api/snippets/relevant. */
export interface RelevantSnippetsPayload {
  resume_id: number;
  job_description: string;
}

/** Payload sent to POST /api/resumes/{id}/variants. */
export interface CreateVariantPayload {
  name: string;
  job_description: string;
  overrides: Record<string, unknown>;
  keyword_analysis?: Record<string, unknown>;
}

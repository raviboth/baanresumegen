import { useMutation, useQueryClient } from "@tanstack/react-query";
import { post } from "@/lib/api";
import type {
  AnalyzePayload,
  AnalyzeResponse,
  OptimizePayload,
  OptimizeResponse,
  RelevantSnippetsPayload,
  RelevantSnippet,
  CreateVariantPayload,
} from "@/types/optimizer";
import type { Variant } from "@/types/resume";

/**
 * Analyze a resume against a job description for keyword matches.
 * POST /api/analyze
 */
export function useAnalyzeKeywords() {
  return useMutation<AnalyzeResponse, Error, AnalyzePayload>({
    mutationFn: (payload) =>
      post<AnalyzeResponse>("/api/analyze", payload),
  });
}

/**
 * Generate AI-powered optimization suggestions for a resume.
 * POST /api/optimize
 */
export function useOptimize() {
  return useMutation<OptimizeResponse, Error, OptimizePayload>({
    mutationFn: (payload) =>
      post<OptimizeResponse>("/api/optimize", payload),
  });
}

/**
 * Fetch snippets ranked by relevance to the job description.
 * POST /api/snippets/relevant
 */
export function useRelevantSnippets() {
  return useMutation<RelevantSnippet[], Error, RelevantSnippetsPayload>({
    mutationFn: (payload) =>
      post<RelevantSnippet[]>("/api/snippets/relevant", payload),
  });
}

/**
 * Create a new variant for a targeted resume with accepted overrides.
 * POST /api/resumes/{id}/variants
 */
export function useCreateVariant(resumeId: number) {
  const queryClient = useQueryClient();

  return useMutation<Variant, Error, CreateVariantPayload>({
    mutationFn: (payload) =>
      post<Variant>(`/api/resumes/${resumeId}/variants`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
      queryClient.invalidateQueries({ queryKey: ["resumes", resumeId] });
    },
  });
}

import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api";
import type { CompareResponse, ResumeSummary, ResumeVariant } from "@/types/comparison";

export function useResumes() {
  return useQuery<ResumeSummary[]>({
    queryKey: ["resumes"],
    queryFn: () => get<ResumeSummary[]>("/api/resumes"),
  });
}

export function useVariants(resumeId: number | null) {
  return useQuery<ResumeVariant[]>({
    queryKey: ["resumes", resumeId, "variants"],
    queryFn: () => get<ResumeVariant[]>(`/api/resumes/${resumeId}/variants`),
    enabled: resumeId !== null,
  });
}

export function useComparison(baseId: number | null, variantId: number | null) {
  return useQuery<CompareResponse>({
    queryKey: ["comparison", baseId, variantId],
    queryFn: () =>
      get<CompareResponse>(
        `/api/compare?base_id=${baseId}&variant_id=${variantId}`
      ),
    enabled: baseId !== null && variantId !== null,
  });
}

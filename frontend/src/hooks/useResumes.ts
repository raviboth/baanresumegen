import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { get, post, put, del } from "@/lib/api";
import type {
  TargetedResume,
  ResumeDetail,
  ResumeWithMeta,
  CreateResumePayload,
  ResumeUpdatePayload,
  ExportResult,
} from "@/types/resume";

const RESUMES_KEY = ["resumes"];

function resumeKey(id: number) {
  return ["resumes", id];
}

export function useResumes() {
  return useQuery<ResumeWithMeta[]>({
    queryKey: RESUMES_KEY,
    queryFn: () => get<ResumeWithMeta[]>("/api/resumes"),
  });
}

export function useResume(id: number | null) {
  return useQuery<ResumeDetail>({
    queryKey: resumeKey(id!),
    queryFn: () => get<ResumeDetail>(`/api/resumes/${id}`),
    enabled: id !== null,
  });
}

export function useUpdateResume() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: ResumeUpdatePayload;
    }) => put<TargetedResume>(`/api/resumes/${id}`, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: resumeKey(variables.id) });
      queryClient.invalidateQueries({ queryKey: RESUMES_KEY });
    },
  });
}

export function useCreateResume() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateResumePayload) =>
      post<TargetedResume>("/api/resumes", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RESUMES_KEY });
    },
  });
}

export function useDeleteResume() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => del<void>(`/api/resumes/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RESUMES_KEY });
    },
  });
}

export function useSyncResumeProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      post<TargetedResume>(`/api/resumes/${id}/sync-profile`),
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: resumeKey(id) });
      queryClient.invalidateQueries({ queryKey: RESUMES_KEY });
    },
  });
}

export function useExportResume() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      post<ExportResult>(`/api/export/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RESUMES_KEY });
    },
  });
}

export function useExportAll() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => post<ExportResult>("/api/export/all"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: RESUMES_KEY });
    },
  });
}

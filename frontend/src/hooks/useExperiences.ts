import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { get, post, put, del } from "@/lib/api";
import type {
  Experience,
  ExperienceFilters,
  ExperienceCreateInput,
  ExperienceUpdateInput,
} from "@/types/experience";

function buildQueryString(filters?: ExperienceFilters): string {
  if (!filters) return "";
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.section_type) params.set("section_type", filters.section_type);
  if (filters.tags && filters.tags.length > 0) {
    params.set("tags", filters.tags.join(","));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function useExperiences(filters?: ExperienceFilters) {
  return useQuery<Experience[]>({
    queryKey: ["experiences", filters],
    queryFn: () =>
      get<{ items: Experience[]; count: number }>(
        `/api/experiences${buildQueryString(filters)}`,
      ).then((res) => res.items),
  });
}

export function useExperience(id: number | null) {
  return useQuery<Experience>({
    queryKey: ["experiences", id],
    queryFn: () => get<Experience>(`/api/experiences/${id}`),
    enabled: id !== null,
  });
}

export function useCreateExperience() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ExperienceCreateInput) =>
      post<Experience>("/api/experiences", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["experiences"] });
    },
  });
}

export function useUpdateExperience() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ExperienceUpdateInput }) =>
      put<Experience>(`/api/experiences/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["experiences"] });
    },
  });
}

export function useDeleteExperience() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => del<void>(`/api/experiences/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["experiences"] });
    },
  });
}

export function useImportExperiences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (experiences: ExperienceCreateInput[]) =>
      post<Experience[]>("/api/experiences/import", experiences),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["experiences"] });
    },
  });
}

export function useExportExperiences(format: "json" | "csv" = "json") {
  return useQuery<Blob>({
    queryKey: ["experiences", "export", format],
    queryFn: async () => {
      const response = await fetch(
        `http://localhost:8000/api/experiences/export?format=${format}`,
        { credentials: "include" }
      );
      if (!response.ok) throw new Error("Export failed");
      return response.blob();
    },
    enabled: false, // only fetch on demand
  });
}

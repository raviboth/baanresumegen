import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { get, post, put, del } from "@/lib/api";
import type {
  Template,
  TemplateSummary,
  CreateTemplatePayload,
  UpdateTemplatePayload,
} from "@/types/template";

const TEMPLATES_KEY = ["templates"];

function templateKey(id: number) {
  return ["templates", id];
}

export function useTemplates() {
  return useQuery<TemplateSummary[]>({
    queryKey: TEMPLATES_KEY,
    queryFn: () =>
      get<{ items: TemplateSummary[]; count: number }>("/api/templates?include_content=false").then(
        (res) => res.items,
      ),
  });
}

export function useTemplate(id: number | null) {
  return useQuery<Template>({
    queryKey: templateKey(id!),
    queryFn: () => get<Template>(`/api/templates/${id}`),
    enabled: id !== null,
  });
}

export function useCreateTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTemplatePayload) =>
      post<Template>("/api/templates", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
    },
  });
}

export function useUpdateTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: UpdateTemplatePayload;
    }) => put<Template>(`/api/templates/${id}`, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
      queryClient.invalidateQueries({
        queryKey: templateKey(variables.id),
      });
    },
  });
}

export function useDeleteTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => del<void>(`/api/templates/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
    },
  });
}

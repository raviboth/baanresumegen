import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { get, post, put, del } from "@/lib/api";
import type {
  Snippet,
  SnippetCategory,
  CreateSnippetPayload,
  UpdateSnippetPayload,
  CreateSnippetCategoryPayload,
  UpdateSnippetCategoryPayload,
} from "@/types/snippet";

function buildSnippetQueryString(categoryId?: number, tags?: string[]): string {
  const params = new URLSearchParams();
  if (categoryId !== undefined) {
    params.set("category_id", String(categoryId));
  }
  if (tags && tags.length > 0) {
    params.set("tags", tags.join(","));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function useSnippets(categoryId?: number, tags?: string[]) {
  return useQuery<Snippet[]>({
    queryKey: ["snippets", categoryId, tags],
    queryFn: () =>
      get<{ items: Snippet[]; count: number }>(
        `/api/snippets${buildSnippetQueryString(categoryId, tags)}`,
      ).then((res) => res.items),
  });
}

export function useSnippet(id: number | null) {
  return useQuery<Snippet>({
    queryKey: ["snippets", id],
    queryFn: () => get<Snippet>(`/api/snippets/${id}`),
    enabled: id !== null,
  });
}

export function useCreateSnippet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSnippetPayload) =>
      post<Snippet>("/api/snippets", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["snippets"] });
    },
  });
}

export function useUpdateSnippet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateSnippetPayload) =>
      put<Snippet>(`/api/snippets/${data.id}`, {
        title: data.title,
        content: data.content,
        category_id: data.category_id,
        tags: data.tags,
        linked_experience_ids: data.linked_experience_ids,
        linked_skill_ids: data.linked_skill_ids,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["snippets"] });
    },
  });
}

export function useDeleteSnippet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => del<void>(`/api/snippets/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["snippets"] });
    },
  });
}

export function useSnippetCategories() {
  return useQuery<SnippetCategory[]>({
    queryKey: ["snippet-categories"],
    queryFn: () =>
      get<{ items: SnippetCategory[]; count: number }>("/api/snippet-categories").then(
        (res) => res.items,
      ),
  });
}

export function useCreateSnippetCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSnippetCategoryPayload) =>
      post<SnippetCategory>("/api/snippet-categories", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["snippet-categories"] });
    },
  });
}

export function useUpdateSnippetCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateSnippetCategoryPayload) =>
      put<SnippetCategory>(`/api/snippet-categories/${data.id}`, {
        name: data.name,
        description: data.description,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["snippet-categories"] });
    },
  });
}

export function useDeleteSnippetCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      del<void>(`/api/snippet-categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["snippet-categories"] });
      queryClient.invalidateQueries({ queryKey: ["snippets"] });
    },
  });
}

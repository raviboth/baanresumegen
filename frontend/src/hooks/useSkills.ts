import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { get, post, put, del } from "@/lib/api";
import type {
  PoolSkill,
  SkillCategory,
  CreateSkillCategoryPayload,
  UpdateSkillCategoryPayload,
  CreatePoolSkillPayload,
} from "@/types/skill";

// ---------------------------------------------------------------------------
// Skill Pool hooks
// ---------------------------------------------------------------------------

export function useSkillPool() {
  return useQuery<PoolSkill[]>({
    queryKey: ["skill-pool"],
    queryFn: () => get<PoolSkill[]>("/api/skill-pool"),
  });
}

export function useCreatePoolSkill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreatePoolSkillPayload) =>
      post<PoolSkill>("/api/skill-pool", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skill-pool"] });
    },
  });
}

export function useDeletePoolSkill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => del<void>(`/api/skill-pool/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skill-pool"] });
    },
  });
}

// ---------------------------------------------------------------------------
// Skill Category hooks
// ---------------------------------------------------------------------------

export function useSkillCategories() {
  return useQuery<SkillCategory[]>({
    queryKey: ["skill-categories"],
    queryFn: () => get<SkillCategory[]>("/api/skill-categories"),
  });
}

export function useCreateSkillCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateSkillCategoryPayload) =>
      post<SkillCategory>("/api/skill-categories", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skill-categories"] });
    },
  });
}

export function useUpdateSkillCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: UpdateSkillCategoryPayload;
    }) => put<SkillCategory>(`/api/skill-categories/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skill-categories"] });
    },
  });
}

export function useDeleteSkillCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => del<void>(`/api/skill-categories/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skill-categories"] });
    },
  });
}

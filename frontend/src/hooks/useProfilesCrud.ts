import { useMutation, useQueryClient } from "@tanstack/react-query";
import { post, put, del } from "@/lib/api";
import type { Profile } from "@/hooks/useProfiles";

// Re-export Profile as ProfileDetail for Settings page compatibility
export type ProfileDetail = Profile;

export interface ProfileLink {
  label: string;
  url: string;
}

export interface ProfileLanguage {
  language: string;
  fluency: string;
}

export interface CreateProfilePayload {
  first_name: string;
  last_name: string;
  email?: string | null;
  phone?: string | null;
  links?: ProfileLink[] | null;
  citizenship_status?: string | null;
  location_city?: string | null;
  location_state?: string | null;
  languages?: ProfileLanguage[] | null;
  custom_header_text?: string | null;
}

export type UpdateProfilePayload = Partial<CreateProfilePayload>;

// ---------------------------------------------------------------------------
// Keys
// ---------------------------------------------------------------------------

const PROFILES_KEY = ["profiles"];

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

export function useCreateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateProfilePayload) =>
      post<Profile>("/api/profiles", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PROFILES_KEY });
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateProfilePayload }) =>
      put<Profile>(`/api/profiles/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PROFILES_KEY });
    },
  });
}

export function useDeleteProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => del<void>(`/api/profiles/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PROFILES_KEY });
    },
  });
}

export function useDuplicateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      post<Profile>(`/api/profiles/${id}/duplicate`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PROFILES_KEY });
    },
  });
}

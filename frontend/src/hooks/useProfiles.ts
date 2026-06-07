import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { get, put } from "@/lib/api";

export interface Profile {
  id: number;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  links: { label: string; url: string }[] | null;
  citizenship_status: string | null;
  location_city: string | null;
  location_state: string | null;
  languages: { language: string; fluency: string }[] | null;
  custom_header_text: string | null;
  created_at: string;
  updated_at: string;
}

export interface Settings {
  id: number;
  active_profile_id: number;
  export_root_path: string;
  auto_export_on_compile: boolean;
  name_format: string;
  default_template_id: number | null;
  llm_base_url: string;
  llm_api_key: string | null;
  llm_api_key_set: boolean;
  llm_api_key_masked: string | null;
  llm_model: string;
  theme: string;
  updated_at: string;
}

/** Helper to get a display name from a Profile */
export function profileDisplayName(p: Profile): string {
  return [p.first_name, p.last_name].filter(Boolean).join(" ") || "Unnamed Profile";
}

export function useProfiles() {
  return useQuery<Profile[]>({
    queryKey: ["profiles"],
    queryFn: () => get<Profile[]>("/api/profiles"),
  });
}

export function useSettings() {
  return useQuery<Settings>({
    queryKey: ["settings"],
    queryFn: () => get<Settings>("/api/settings"),
  });
}

export function useActiveProfile() {
  const profilesQuery = useProfiles();
  const settingsQuery = useSettings();

  const activeProfile = profilesQuery.data?.find(
    (p) => p.id === settingsQuery.data?.active_profile_id
  ) ?? null;

  return {
    activeProfile,
    profiles: profilesQuery.data ?? [],
    isLoading: profilesQuery.isLoading || settingsQuery.isLoading,
    isError: profilesQuery.isError || settingsQuery.isError,
  };
}

export function useSwitchProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (profileId: number) =>
      put<Settings>("/api/settings", { active_profile_id: profileId }),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}

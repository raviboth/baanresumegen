import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { get, put, post } from "@/lib/api";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AppSettings {
  active_profile_id: number | null;
  theme?: string;
  export_root_path?: string;
  auto_export_on_compile?: boolean;
  name_format?: "last_first" | "first_last";
  default_template_id?: number | null;
  llm_base_url?: string;
  llm_api_key?: string;
  llm_model?: string;
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

const SETTINGS_KEY = ["settings"];

export function useAppSettings() {
  return useQuery<AppSettings>({
    queryKey: SETTINGS_KEY,
    queryFn: () => get<AppSettings>("/api/settings"),
  });
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

export function useUpdateSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Partial<AppSettings>) =>
      put<AppSettings>("/api/settings", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SETTINGS_KEY });
    },
  });
}

export interface VerifyLlmResult {
  valid: boolean;
  error?: string;
}

export function useVerifyLlm() {
  return useMutation({
    mutationFn: () =>
      post<VerifyLlmResult>("/api/settings/verify-llm"),
  });
}

export function useDataExport() {
  return useMutation({
    mutationFn: async () => {
      const data = await post<Record<string, unknown>>("/api/data/export");
      // Trigger browser download
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `baanresumegen-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return data;
    },
  });
}

export function useDataImport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const text = await file.text();
      const data = JSON.parse(text);
      return post<{ message: string }>("/api/data/import", data);
    },
    onSuccess: () => {
      // Everything may have changed
      queryClient.invalidateQueries();
    },
  });
}

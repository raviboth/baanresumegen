import { useMutation, useQueryClient } from "@tanstack/react-query";
import { post } from "@/lib/api";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ImportContact {
  name: string | null;
  email: string | null;
  phone: string | null;
  links: { label: string; url: string }[] | null;
}

export interface ImportEntry {
  company: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  status: string | null;
  gpa: string | null;
  bullets: string[];
  section_type: string;
}

export interface ImportSkillGroup {
  category: string;
  items: string[];
}

export interface ParseResponse {
  contact: ImportContact;
  summary: string;
  entries: ImportEntry[];
  skill_groups: ImportSkillGroup[];
  raw_text: string;
}

export interface CommitRequest {
  resume_name: string;
  template_id: number;
  summary: string;
  entries: ImportEntry[];
  skill_groups: ImportSkillGroup[];
}

export interface CommitResponse {
  resume_id: number;
  experiences_created: number;
  skills_created: number;
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

const API_BASE = "http://localhost:8000";

export function useParseResume() {
  return useMutation<ParseResponse, Error, File>({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_BASE}/api/import/parse`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        let message = `Parse failed (${response.status})`;
        try {
          const body = await response.json();
          if (body.detail) message = String(body.detail);
        } catch {
          // ignore
        }
        throw new Error(message);
      }

      return response.json();
    },
  });
}

export function useCommitImport() {
  const queryClient = useQueryClient();

  return useMutation<CommitResponse, Error, CommitRequest>({
    mutationFn: (data) => post<CommitResponse>("/api/import/commit", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resumes"] });
      queryClient.invalidateQueries({ queryKey: ["experiences"] });
      queryClient.invalidateQueries({ queryKey: ["skill-pool"] });
      queryClient.invalidateQueries({ queryKey: ["skill-categories"] });
    },
  });
}

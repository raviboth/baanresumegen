export interface TargetedResume {
  id: number;
  profile_id: number;
  template_id: number;
  name: string;
  header_info: Record<string, unknown>;
  selected_experience_ids: number[] | null;
  selected_skill_ids: number[] | null;
  section_order: string[] | null;
  export_folder_name: string | null;
  last_export_hash: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResumeDetail extends TargetedResume {
  warnings: string[];
}

export interface Variant {
  id: number;
  targeted_resume_id: number;
  name: string;
  job_description: string;
  overrides: Record<string, unknown>;
  keyword_analysis: Record<string, unknown> | null;
  last_export_hash: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResumeWithMeta extends TargetedResume {
  variant_count?: number;
}

export interface CreateResumePayload {
  name: string;
  template_id: number;
}

export interface ResumeUpdatePayload {
  template_id?: number;
  name?: string;
  header_info?: Record<string, unknown> | null;
  selected_experience_ids?: number[] | null;
  selected_skill_ids?: number[] | null;
  section_order?: string[] | null;
  export_folder_name?: string | null;
}

export interface ExportResult {
  exported: number;
  skipped: number;
  errors: string[];
}

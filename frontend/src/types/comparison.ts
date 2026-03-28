export interface BulletDiff {
  experience_id: number;
  company: string;
  title: string;
  base_bullets: string[];
  variant_bullets: string[];
}

export interface CompareResponse {
  changed_bullets: BulletDiff[];
  added_experience_ids: number[];
  removed_experience_ids: number[];
  added_skill_ids: number[];
  removed_skill_ids: number[];
  base_summary: string | null;
  variant_summary: string | null;
  base_section_order: string[];
  variant_section_order: string[];
}

export interface ResumeSummary {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface ResumeVariant {
  id: number;
  resume_id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

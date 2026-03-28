export type SectionType = "work" | "education" | "project" | "certification" | "summary";

export interface Experience {
  id: number;
  profile_id: number;
  company: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  status: string | null;
  gpa: string | null;
  bullets: string[];
  tags: string[];
  section_type: SectionType;
  created_at: string;
  updated_at: string;
}

export interface ExperienceFilters {
  search?: string;
  section_type?: SectionType;
  tags?: string[];
}

export type ExperienceCreateInput = Omit<
  Experience,
  "id" | "profile_id" | "created_at" | "updated_at"
>;

export type ExperienceUpdateInput = Partial<ExperienceCreateInput>;

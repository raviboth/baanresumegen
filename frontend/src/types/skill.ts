// Global skill pool entry
export interface PoolSkill {
  id: number;
  name: string;
  created_at: string;
}

// Profile-scoped skill category
export interface SkillCategory {
  id: number;
  profile_id: number;
  name: string;
  display_title: string;
  skill_ids: number[] | null;
  created_at: string;
  updated_at: string;
}

export interface CreateSkillCategoryPayload {
  name: string;
  display_title: string;
  skill_ids?: number[];
}

export interface UpdateSkillCategoryPayload {
  name?: string;
  display_title?: string;
  skill_ids?: number[];
}

export interface CreatePoolSkillPayload {
  name: string;
}

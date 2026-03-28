export interface Snippet {
  id: number;
  profile_id: number;
  category_id: number | null;
  title: string;
  content: string;
  tags: string[];
  linked_experience_ids: number[];
  linked_skill_ids: number[];
  created_at: string;
  updated_at: string;
}

export interface SnippetCategory {
  id: number;
  profile_id: number;
  name: string;
  description: string;
  created_at: string;
}

export interface CreateSnippetPayload {
  title: string;
  content: string;
  category_id: number | null;
  tags: string[];
  linked_experience_ids: number[];
  linked_skill_ids: number[];
}

export interface UpdateSnippetPayload extends CreateSnippetPayload {
  id: number;
}

export interface CreateSnippetCategoryPayload {
  name: string;
  description: string;
}

export interface UpdateSnippetCategoryPayload extends CreateSnippetCategoryPayload {
  id: number;
}

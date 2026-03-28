export interface Template {
  id: number;
  profile_id: number;
  name: string;
  html_content: string;
  css_content: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface TemplateSummary {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateTemplatePayload {
  name: string;
  html_content: string;
  css_content: string;
  description?: string | null;
}

export interface UpdateTemplatePayload {
  name: string;
  html_content: string;
  css_content: string;
  description?: string | null;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  published: boolean;
}

export interface UpdateProjectInput {
  title?: string;
  summary?: string | null;
}

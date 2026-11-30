export interface Project {
  id: string;
  title: string;
  summary: string | null;
  published: boolean;
}

export interface CreateProjectInput {
  title: string;
  summary?: string;
}

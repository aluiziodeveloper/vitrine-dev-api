import { z } from 'zod';

export const createProjectSchema = z.strictObject({
  title: z.string().trim().min(1).max(100),
  summary: z.string().trim().max(280).optional(),
});

export type CreateProjectDto = z.infer<typeof createProjectSchema>;

export const listProjectsQuerySchema = z.object({
  published: z.stringbool().optional(),
});

export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;

import { z } from 'zod';

export const createProjectSchema = z.object({
  title: z.string().trim().min(1).max(100),
  summary: z.string().trim().max(280).optional(),
});

export type CreateProjectDto = z.infer<typeof createProjectSchema>;

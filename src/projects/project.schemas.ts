import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination.js';

export const createProjectSchema = z.strictObject({
  title: z.string().trim().min(1).max(100),
  summary: z.string().trim().max(280).optional(),
  description: z.string().trim().max(2000).optional(),
});

export type CreateProjectDto = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema
  .extend({
    summary: z.string().trim().max(280).nullable(),
    description: z.string().trim().max(2000).nullable(),
  })
  .partial();

export type UpdateProjectDto = z.infer<typeof updateProjectSchema>;

export const listProjectsQuerySchema = z.object({
  published: z.stringbool().optional(),
});

export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;

export const setProjectTechnologiesSchema = z.strictObject({
  technologyIds: z.array(z.uuid()),
});

export type SetProjectTechnologiesDto = z.infer<
  typeof setProjectTechnologiesSchema
>;

export const portfolioQuerySchema = paginationQuerySchema.extend({
  technology: z.string().trim().min(1).optional(),
});

export type PortfolioQuery = z.infer<typeof portfolioQuerySchema>;

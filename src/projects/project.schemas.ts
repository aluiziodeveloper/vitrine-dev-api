import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination.js';
import { technologySchema } from '../technologies/technology.schemas.js';

export const createProjectSchema = z.strictObject({
  title: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .meta({ description: 'Nome do projeto', example: 'Vitrine Dev' }),
  summary: z
    .string()
    .trim()
    .max(280)
    .optional()
    .meta({ description: 'Uma frase para a lista de projetos' }),
  description: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .meta({ description: 'O texto da página do projeto' }),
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

// What the API answers: it documents the response, and a test checks it.
export const projectSchema = z
  .strictObject({
    id: z.uuid(),
    slug: z.string(),
    title: z.string(),
    summary: z.string().nullable(),
    description: z.string().nullable(),
    published: z.boolean(),
    featuredAt: z.iso.datetime().nullable(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    technologies: z.array(technologySchema),
  })
  .meta({ id: 'Project' });

export const reindexResultSchema = z
  .strictObject({
    indexed: z.number().int().meta({
      description: 'Quantos projetos publicados ganharam um vetor novo',
    }),
  })
  .meta({ id: 'ReindexResult' });

export type ReindexResult = z.infer<typeof reindexResultSchema>;

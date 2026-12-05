import { z } from 'zod';

export const draftProjectSchema = z.strictObject({
  notes: z.string().trim().min(20).max(5000),
});

export type DraftProjectDto = z.infer<typeof draftProjectSchema>;

// What the model must answer. Each .describe() goes to the model with the schema.
export const projectDraftSchema = z.object({
  title: z
    .string()
    .min(3)
    .max(100)
    .describe('Título curto do projeto, em português'),
  summary: z
    .string()
    .min(10)
    .max(280)
    .describe('Resumo de uma frase curta, em português'),
  description: z
    .string()
    .min(40)
    .max(2000)
    .describe('Descrição de dois ou três parágrafos curtos, em português'),
  technologies: z
    .array(z.string().min(1).max(40))
    .min(1)
    .max(8)
    .describe('Tecnologias usadas, como NestJS ou PostgreSQL'),
});

export type ProjectDraft = z.infer<typeof projectDraftSchema>;

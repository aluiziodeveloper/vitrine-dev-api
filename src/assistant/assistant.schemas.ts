import { z } from 'zod';

export const askQuestionSchema = z.strictObject({
  question: z.string().trim().min(3).max(300),
});

export type AskQuestionDto = z.infer<typeof askQuestionSchema>;

// What the model must answer. The code checks the slugs before anyone sees them (RN13).
export const assistantAnswerSchema = z.object({
  answerable: z
    .boolean()
    .describe('false quando nenhum projeto da lista responde à pergunta'),
  answer: z
    .string()
    .max(600)
    .describe('Resposta de até 2 frases, em português do Brasil'),
  citedSlugs: z
    .array(z.string())
    .max(3)
    .describe('Slugs dos projetos usados na resposta; vazio sem resposta'),
});

export type AssistantAnswer = z.infer<typeof assistantAnswerSchema>;

// What the API answers to the recruiter.
export const portfolioAnswerSchema = z
  .strictObject({
    answerable: z.boolean(),
    answer: z.string(),
    citations: z
      .array(z.strictObject({ slug: z.string(), title: z.string() }))
      .meta({
        description: 'Os projetos publicados em que a resposta se apoia',
      }),
  })
  .meta({ id: 'PortfolioAnswer' });

export type PortfolioAnswer = z.infer<typeof portfolioAnswerSchema>;

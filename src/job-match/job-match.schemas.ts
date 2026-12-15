import { z } from 'zod';

// What the free agent must answer: the evidence, what is missing, a score
// and a summary. Every field comes from the model.
export const agentJobMatchSchema = z.object({
  evidence: z
    .array(
      z.object({
        requirement: z.string().max(100),
        slug: z.string().max(100),
        reason: z.string().max(300),
      }),
    )
    .max(8)
    .describe(
      'Cada requisito da vaga que um projeto prova, com o slug desse projeto',
    ),
  missing: z
    .array(z.string().max(100))
    .max(8)
    .describe('Requisitos que nenhum projeto prova'),
  fit: z
    .number()
    .int()
    .min(0)
    .max(100)
    .describe('Quanto da vaga os projetos provam, de 0 a 100'),
  summary: z.string().max(500).describe('Até 3 frases, em português do Brasil'),
});

export type AgentJobMatch = z.infer<typeof agentJobMatchSchema>;

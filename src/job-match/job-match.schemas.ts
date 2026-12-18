import { z } from 'zod';
import { splitSentences } from './requirement-match.js';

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

// The controlled flow (RN14): the model only lists the requirements and writes
// the summary. The evidence and the score come from the code.

// One model call per sentence (RN15): the cap bounds what one job can cost.
export const MAX_SENTENCES = 30;

export const jobMatchRequestSchema = z.strictObject({
  description: z
    .string()
    .trim()
    .min(50)
    .max(4000)
    .check((ctx) => {
      const sentences = splitSentences(ctx.value).length;
      if (sentences > MAX_SENTENCES) {
        ctx.issues.push({
          code: 'custom',
          input: ctx.value,
          message: `The job description has ${sentences} sentences; the limit is ${MAX_SENTENCES}`,
        });
      }
    }),
});

export type JobMatchRequest = z.infer<typeof jobMatchRequestSchema>;

export const jobRequirementsSchema = z.object({
  requirements: z
    .array(z.string().max(60))
    .max(10)
    .describe(
      'Cada tecnologia ou habilidade pedida na vaga, em poucas palavras, como está escrita no texto',
    ),
});

export type JobRequirements = z.infer<typeof jobRequirementsSchema>;

export const jobMatchSchema = z
  .strictObject({
    fit: z.number().int().min(0).max(100).meta({
      description: 'Porcentagem dos requisitos provados por algum projeto',
    }),
    requirements: z.array(
      z.strictObject({
        name: z.string(),
        projects: z
          .array(z.strictObject({ slug: z.string(), title: z.string() }))
          .meta({
            description:
              'Os projetos publicados que provam o requisito; vazio quando nenhum prova',
          }),
      }),
    ),
    summary: z.string(),
  })
  .meta({ id: 'JobMatch' });

export type JobMatch = z.infer<typeof jobMatchSchema>;

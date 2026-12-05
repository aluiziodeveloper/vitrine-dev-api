import { z } from 'zod';

export const aiStatusSchema = z
  .strictObject({
    provider: z.string(),
    model: z.string(),
    answer: z.string(),
    outputTokens: z.int(),
    ms: z.int().meta({ description: 'Tempo da resposta, em milissegundos' }),
  })
  .meta({ id: 'AiStatus' });

export type AiStatus = z.infer<typeof aiStatusSchema>;

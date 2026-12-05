import { z } from 'zod';

export const contactCategories = [
  'proposal',
  'question',
  'compliment',
  'spam',
] as const;

// What the model must answer. The definition of each category goes in .describe().
export const contactTriageSchema = z.object({
  category: z
    .enum(contactCategories)
    .describe(
      'proposal: oferta de trabalho, vaga, freela ou parceria. ' +
        'question: dúvida sobre um projeto ou sobre tecnologia. ' +
        'compliment: elogio ou agradecimento, sem pedido. ' +
        'spam: propaganda, golpe ou mensagem sem relação com o portfólio.',
    ),
  summary: z
    .string()
    .min(5)
    .max(300)
    .describe('Resumo de uma linha, em português'),
});

export type ContactTriage = z.infer<typeof contactTriageSchema>;

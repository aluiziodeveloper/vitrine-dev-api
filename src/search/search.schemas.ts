import { z } from 'zod';

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(200),
  limit: z.coerce.number().int().min(1).max(10).default(5),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;

export const searchResultSchema = z
  .strictObject({
    slug: z.string(),
    title: z.string(),
    distance: z.number().min(0).max(2).meta({
      description:
        'Distância de cosseno até a busca: 0 é o mesmo sentido; quanto menor, mais perto',
    }),
  })
  .meta({ id: 'SearchResult' });

export type SearchResult = z.infer<typeof searchResultSchema>;

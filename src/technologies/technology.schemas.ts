import { z } from 'zod';

export const createTechnologySchema = z.strictObject({
  name: z.string().trim().min(1).max(50),
});

export type CreateTechnologyDto = z.infer<typeof createTechnologySchema>;

// What the API answers: it documents the response, and a test checks it.
export const technologySchema = z
  .strictObject({
    id: z.uuid(),
    name: z.string(),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: 'Technology' });

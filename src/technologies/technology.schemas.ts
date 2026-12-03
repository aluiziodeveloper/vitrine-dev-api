import { z } from 'zod';

export const createTechnologySchema = z.strictObject({
  name: z.string().trim().min(1).max(50),
});

export type CreateTechnologyDto = z.infer<typeof createTechnologySchema>;

import { z } from 'zod';

// The body of every error (ErrorResponseFilter): it documents the 4xx and 5xx answers.
export const errorResponseSchema = z
  .strictObject({
    statusCode: z.int().min(400).max(599),
    error: z.string(),
    message: z.string(),
    details: z.array(z.string()).optional(),
    path: z.string(),
    requestId: z.uuid().optional(),
  })
  .meta({ id: 'ErrorResponse' });

export type ErrorResponse = z.infer<typeof errorResponseSchema>;

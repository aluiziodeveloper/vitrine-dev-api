import { z } from 'zod';
import { REQUEST_ID_PATTERN } from './request-id.middleware.js';

// The body of every error (ErrorResponseFilter): it documents the 4xx and 5xx answers.
export const errorResponseSchema = z
  .strictObject({
    statusCode: z.int().min(400).max(599),
    error: z.string(),
    message: z.string(),
    details: z.array(z.string()).optional(),
    path: z.string(),
    // A UUID, or the id the client sent in X-Request-Id (RequestIdMiddleware).
    requestId: z.string().regex(REQUEST_ID_PATTERN).optional(),
  })
  .meta({ id: 'ErrorResponse' });

export type ErrorResponse = z.infer<typeof errorResponseSchema>;

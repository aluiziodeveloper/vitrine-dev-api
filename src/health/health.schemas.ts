import { z } from 'zod';

const indicatorSchema = z.strictObject({
  status: z.literal('up'),
  responseTime: z.number().optional(),
});

/** What the API answers when it is healthy: it documents the response, and a test checks it. */
export const healthSchema = z
  .strictObject({
    status: z.literal('ok'),
    info: z.record(z.string(), indicatorSchema),
    error: z.strictObject({}),
    details: z.record(z.string(), indicatorSchema),
  })
  .meta({ id: 'Health' });

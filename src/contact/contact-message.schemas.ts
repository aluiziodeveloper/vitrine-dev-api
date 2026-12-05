import { z } from 'zod';
import { paginationQuerySchema } from '../common/pagination.js';
import { contactCategories } from './contact-triage.schemas.js';

export const createContactMessageSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.email(),
  message: z.string().trim().min(10).max(2000),
});

export type CreateContactMessageDto = z.infer<
  typeof createContactMessageSchema
>;

export const listContactMessagesQuerySchema = paginationQuerySchema.extend({
  archived: z.stringbool().default(false),
  category: z.enum([...contactCategories, 'unclassified']).optional(),
});

export type ListContactMessagesQuery = z.infer<
  typeof listContactMessagesQuerySchema
>;

// What the API answers: it documents the response, and a test checks it.
export const contactMessageSchema = z
  .strictObject({
    id: z.uuid(),
    name: z.string(),
    email: z.string(),
    message: z.string(),
    category: z.enum(contactCategories).nullable(),
    aiSummary: z.string().nullable(),
    archivedAt: z.iso.datetime().nullable(),
    createdAt: z.iso.datetime(),
  })
  .meta({ id: 'ContactMessage' });

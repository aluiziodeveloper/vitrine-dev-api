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

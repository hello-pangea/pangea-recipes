import { z } from 'zod';

export const tagSchema = z.object({
  id: z.uuid().describe('unique id'),
  name: z.string().min(1),
});

export type Tag = z.infer<typeof tagSchema>;

export const createTagDtoSchema = z.object({
  /** Trimmed. Reuses the user's tag with the same name, if any. */
  name: z.string().trim().min(1),
});

export type CreateTagDto = z.infer<typeof createTagDtoSchema>;

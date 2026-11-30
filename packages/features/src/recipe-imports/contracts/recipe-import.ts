import { z } from 'zod';

export const recipeImportSchema = z
  .object({
    id: z.uuid(),
    createdAt: z.coerce.date(),
    userId: z.uuid(),
    url: z.url(),
    error: z.string().nullable(),
    status: z.enum(['parsing', 'complete', 'failed']),
    /** The saved recipe once `status` is `complete`; null if it was since deleted. */
    recipeId: z.uuid().nullable(),
  })
  .meta({
    id: 'RecipeImport',
  });

export type RecipeImport = z.infer<typeof recipeImportSchema>;

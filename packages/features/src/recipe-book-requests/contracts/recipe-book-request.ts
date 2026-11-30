import { z } from 'zod';

export const recipeBookRequestSchema = z
  .object({
    id: z.uuid(),

    createdAt: z.coerce.date(),

    userId: z.uuid(),
    name: z.string().nullable(),
  })
  .meta({
    id: 'RecipeBookRequest',
  });

export type RecipeBookRequest = z.infer<typeof recipeBookRequestSchema>;

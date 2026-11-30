import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookSchema, recipeBookVisibilitySchema } from './recipe-book.ts';

export const recipeBookInputSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1).optional().nullable(),
  visibility: recipeBookVisibilitySchema.optional(),
});

export const createRecipeBookContract = defineContract('recipe-books', {
  method: 'post',
  body: recipeBookInputSchema,
  response: apiResponses({
    base: sessionMutationErrorResponses,
    success: {
      201: z.object({
        recipeBook: recipeBookSchema,
      }),
    },
  }),
});

export type CreateRecipeBookBody = z.infer<typeof createRecipeBookContract.body>;

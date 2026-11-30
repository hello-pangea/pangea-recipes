import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { canonicalIngredientProblems } from './canonical-ingredient-problems.ts';
import { canonicalIngredientSchema } from './canonical-ingredient.ts';
import { canonicalIngredientInputSchema } from './create-canonical-ingredient.ts';

/** Admin only. Sending `aliases` replaces the whole list. */
export const updateCanonicalIngredientContract = defineContract('canonical-ingredients/:id', {
  method: 'patch',
  params: z.object({
    id: z.uuidv4(),
  }),
  body: canonicalIngredientInputSchema.partial(),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [
      canonicalIngredientProblems.canonicalIngredientNotFound,
      canonicalIngredientProblems.iconNotFound,
      canonicalIngredientProblems.nameTaken,
    ],
    success: {
      200: z.object({
        canonicalIngredient: canonicalIngredientSchema,
      }),
    },
  }),
});

export type UpdateCanonicalIngredientBody = z.infer<typeof updateCanonicalIngredientContract.body>;

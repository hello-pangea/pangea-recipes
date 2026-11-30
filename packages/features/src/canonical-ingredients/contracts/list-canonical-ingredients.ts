import { z } from 'zod';
import { apiResponses, sessionQueryErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { canonicalIngredientSchema } from './canonical-ingredient.ts';

export const listCanonicalIngredientsContract = defineContract('canonical-ingredients', {
  method: 'get',
  response: apiResponses({
    base: sessionQueryErrorResponses,
    success: {
      200: z.object({
        canonicalIngredients: z.array(canonicalIngredientSchema),
      }),
    },
  }),
});

import { z } from 'zod';
import { apiResponses, sessionQueryErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { canonicalIngredientProblems } from './canonical-ingredient-problems.ts';
import { canonicalIngredientSchema } from './canonical-ingredient.ts';

export const getCanonicalIngredientContract = defineContract('canonical-ingredients/:id', {
  method: 'get',
  params: z.object({
    id: z.uuidv4(),
  }),
  response: apiResponses({
    base: sessionQueryErrorResponses,
    problems: [canonicalIngredientProblems.canonicalIngredientNotFound],
    success: {
      200: z.object({
        canonicalIngredient: canonicalIngredientSchema,
      }),
    },
  }),
});

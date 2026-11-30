import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { canonicalIngredientProblems } from './canonical-ingredient-problems.ts';

/** Admin only. Ingredients that referenced it keep their text and lose the link. */
export const deleteCanonicalIngredientContract = defineContract('canonical-ingredients/:id', {
  method: 'delete',
  params: z.object({
    id: z.uuidv4(),
  }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [canonicalIngredientProblems.canonicalIngredientNotFound],
    success: {
      204: z.void(),
    },
  }),
});

import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeProblems } from './recipe-problems.ts';

export const deleteRecipeContract = defineContract('recipes/:id', {
  method: 'delete',
  params: z.object({
    id: z.uuidv4(),
  }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [recipeProblems.recipeNotFound, recipeProblems.recipeOwnerRequired],
    success: {
      204: z.void(),
    },
  }),
});

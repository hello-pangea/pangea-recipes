import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { updateRecipeBodySchema } from './recipe-input.ts';
import { recipeProblems } from './recipe-problems.ts';
import { recipeSchema } from './recipe.ts';

export const updateRecipeContract = defineContract('recipes/:id', {
  method: 'patch',
  params: z.object({
    id: z.uuid(),
  }),
  body: updateRecipeBodySchema,
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [
      recipeProblems.recipeNotFound,
      recipeProblems.recipeOwnerRequired,
      recipeProblems.linkedRecipeInvalid,
      recipeProblems.tagNotFound,
    ],
    success: {
      200: z.object({
        recipe: recipeSchema,
      }),
    },
  }),
});

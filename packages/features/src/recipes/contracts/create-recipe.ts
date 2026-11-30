import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { createRecipeBodySchema } from './recipe-input.ts';
import { recipeProblems } from './recipe-problems.ts';
import { recipeSchema } from './recipe.ts';

export const createRecipeContract = defineContract('recipes', {
  method: 'post',
  body: createRecipeBodySchema,
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [recipeProblems.linkedRecipeInvalid, recipeProblems.tagNotFound],
    success: {
      201: z.object({
        recipe: recipeSchema,
      }),
    },
  }),
});

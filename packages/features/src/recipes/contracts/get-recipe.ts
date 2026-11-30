import { z } from 'zod';
import { apiResponses, optionalSessionQueryErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeProblems } from './recipe-problems.ts';
import { recipeSchema } from './recipe.ts';

/** Recipes are shareable by link, so reading one needs no session. */
export const getRecipeContract = defineContract('recipes/:id', {
  method: 'get',
  params: z.object({
    id: z.uuidv4(),
  }),
  response: apiResponses({
    base: optionalSessionQueryErrorResponses,
    problems: [recipeProblems.recipeNotFound],
    success: {
      200: z.object({
        recipe: recipeSchema,
      }),
    },
  }),
});

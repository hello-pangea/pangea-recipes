import { z } from 'zod';
import { apiResponses, sessionQueryErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookProblems } from '../../recipe-books/contracts/recipe-book-problems.ts';
import { recipeSummarySchema } from './recipe-summary.ts';

/**
 * Lists the signed-in user's recipes, or the recipes in a book they can read.
 * `userId`, when sent, must be the signed-in user.
 */
export const listRecipesContract = defineContract('recipes', {
  method: 'get',
  querystring: z.object({
    userId: z.uuidv4().optional(),
    recipeBookId: z.uuidv4().optional(),
  }),
  response: apiResponses({
    base: sessionQueryErrorResponses,
    problems: [recipeBookProblems.recipeBookNotFound],
    success: {
      200: z.object({
        recipes: recipeSummarySchema.array(),
      }),
    },
  }),
});

export type ListRecipesFilter = z.infer<typeof listRecipesContract.querystring>;

import { z } from 'zod';
import { apiResponses, sessionQueryErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookProblems } from './recipe-book-problems.ts';
import { recipeBookSchema } from './recipe-book.ts';

/** Public books are readable by any signed-in user; private books by members. */
export const getRecipeBookContract = defineContract('recipe-books/:id', {
  method: 'get',
  params: z.object({
    id: z.uuidv4(),
  }),
  response: apiResponses({
    base: sessionQueryErrorResponses,
    problems: [recipeBookProblems.recipeBookNotFound],
    success: {
      200: z.object({
        recipeBook: recipeBookSchema,
      }),
    },
  }),
});

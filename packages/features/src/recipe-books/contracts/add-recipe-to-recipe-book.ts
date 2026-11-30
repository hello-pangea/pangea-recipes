import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookProblems } from './recipe-book-problems.ts';
import { recipeBookSchema } from './recipe-book.ts';

/** Editors and owners only. */
export const addRecipeToRecipeBookContract = defineContract('recipe-books/:id/recipes', {
  method: 'post',
  params: z.object({
    id: z.uuidv4(),
  }),
  body: z.object({
    recipeId: z.uuidv4(),
  }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [
      recipeBookProblems.recipeBookNotFound,
      recipeBookProblems.editorRequired,
      recipeBookProblems.recipeNotFound,
      recipeBookProblems.recipeAlreadyInBook,
    ],
    success: {
      200: z.object({
        recipeBook: recipeBookSchema,
      }),
    },
  }),
});

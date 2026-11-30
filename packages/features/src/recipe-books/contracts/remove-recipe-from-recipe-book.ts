import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookProblems } from './recipe-book-problems.ts';
import { recipeBookSchema } from './recipe-book.ts';

/** Editors and owners only. Removing a recipe that is not in the book is a no-op. */
export const removeRecipeFromRecipeBookContract = defineContract(
  'recipe-books/:id/recipes/:recipeId',
  {
    method: 'delete',
    params: z.object({
      id: z.uuid(),
      recipeId: z.uuid(),
    }),
    response: apiResponses({
      base: sessionMutationErrorResponses,
      problems: [recipeBookProblems.recipeBookNotFound, recipeBookProblems.editorRequired],
      success: {
        200: z.object({
          recipeBook: recipeBookSchema,
        }),
      },
    }),
  },
);

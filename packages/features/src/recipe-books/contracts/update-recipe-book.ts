import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookInputSchema } from './create-recipe-book.ts';
import { recipeBookProblems } from './recipe-book-problems.ts';
import { recipeBookSchema } from './recipe-book.ts';

/** Editors and owners only. */
export const updateRecipeBookContract = defineContract('recipe-books/:id', {
  method: 'patch',
  params: z.object({
    id: z.uuidv4(),
  }),
  body: recipeBookInputSchema.partial(),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [recipeBookProblems.recipeBookNotFound, recipeBookProblems.editorRequired],
    success: {
      200: z.object({
        recipeBook: recipeBookSchema,
      }),
    },
  }),
});

export type UpdateRecipeBookBody = z.infer<typeof updateRecipeBookContract.body>;

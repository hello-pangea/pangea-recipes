import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookProblems } from '../../recipe-books/contracts/recipe-book-problems.ts';
import { recipeBookRequestProblems } from './recipe-book-request-problems.ts';

/** Editors and owners of the requested book only. */
export const declineRecipeBookRequestContract = defineContract('recipe-book-requests/:id/decline', {
  method: 'post',
  params: z.object({
    id: z.uuidv4(),
  }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [recipeBookRequestProblems.requestNotFound, recipeBookProblems.editorRequired],
    success: {
      204: z.void(),
    },
  }),
});

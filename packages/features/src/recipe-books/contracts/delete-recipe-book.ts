import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookProblems } from './recipe-book-problems.ts';

/** Owners only. The book's recipes stay with the people who added them. */
export const deleteRecipeBookContract = defineContract('recipe-books/:id', {
  method: 'delete',
  params: z.object({
    id: z.uuidv4(),
  }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [recipeBookProblems.recipeBookNotFound, recipeBookProblems.ownerRequired],
    success: {
      204: z.void(),
    },
  }),
});

import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookProblems } from '../../recipe-books/contracts/recipe-book-problems.ts';
import { recipeBookRequestProblems } from './recipe-book-request-problems.ts';

/** The signed-in user asks to join a book; its owners are emailed. */
export const requestAccessToRecipeBookContract = defineContract('recipe-book-requests', {
  method: 'post',
  body: z.object({
    recipeBookId: z.uuidv4(),
  }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [
      recipeBookProblems.recipeBookNotFound,
      recipeBookRequestProblems.alreadyRequested,
      recipeBookRequestProblems.alreadyMember,
    ],
    success: {
      204: z.void(),
    },
  }),
});

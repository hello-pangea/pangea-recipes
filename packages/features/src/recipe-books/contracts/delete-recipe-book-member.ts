import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookProblems } from './recipe-book-problems.ts';

/**
 * Anyone may leave a book. Editors and owners may remove others, and only owners
 * may remove an owner.
 */
export const deleteRecipeBookMemberContract = defineContract('recipe-books/:id/members/:userId', {
  method: 'delete',
  params: z.object({
    id: z.uuidv4(),
    userId: z.uuidv4(),
  }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [
      recipeBookProblems.recipeBookNotFound,
      recipeBookProblems.memberNotFound,
      recipeBookProblems.editorRequired,
      recipeBookProblems.ownerRequired,
    ],
    success: {
      204: z.void(),
    },
  }),
});

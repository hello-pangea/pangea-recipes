import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookProblems } from './recipe-book-problems.ts';

/** Editors and owners only. */
export const deleteRecipeBookInviteContract = defineContract('recipe-books/:id/invitations', {
  method: 'delete',
  params: z.object({
    id: z.uuidv4(),
  }),
  body: z.object({
    inviteeEmail: z.email(),
  }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [
      recipeBookProblems.recipeBookNotFound,
      recipeBookProblems.editorRequired,
      recipeBookProblems.inviteNotFound,
    ],
    success: {
      204: z.void(),
    },
  }),
});

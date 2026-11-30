import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookProblems } from './recipe-book-problems.ts';
import { recipeBookRoleSchema } from './recipe-book.ts';

/**
 * Editors and owners only; only owners may grant `owner`. Existing users join
 * immediately, and other emails receive an invite that sign-up claims.
 */
export const inviteMembersToRecipeBookContract = defineContract('recipe-books/:id/members', {
  method: 'post',
  params: z.object({
    id: z.uuidv4(),
  }),
  body: z.object({
    emails: z.array(z.email()).optional(),
    userIds: z.array(z.uuidv4()).optional(),
    role: recipeBookRoleSchema,
  }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [
      recipeBookProblems.recipeBookNotFound,
      recipeBookProblems.editorRequired,
      recipeBookProblems.ownerRequired,
      recipeBookProblems.inviteeRequired,
    ],
    success: {
      204: z.void(),
    },
  }),
});

export type InviteMembersToRecipeBookBody = z.infer<typeof inviteMembersToRecipeBookContract.body>;

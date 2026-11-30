import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookProblems } from '../../recipe-books/contracts/recipe-book-problems.ts';
import { recipeBookRoleSchema } from '../../recipe-books/contracts/recipe-book.ts';
import { recipeBookRequestProblems } from './recipe-book-request-problems.ts';

/** Editors and owners of the requested book only; only owners may grant `owner`. */
export const acceptRecipeBookRequestContract = defineContract('recipe-book-requests/:id/accept', {
  method: 'post',
  params: z.object({
    id: z.uuidv4(),
  }),
  body: z.object({
    role: recipeBookRoleSchema,
  }),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    problems: [
      recipeBookRequestProblems.requestNotFound,
      recipeBookProblems.editorRequired,
      recipeBookProblems.ownerRequired,
    ],
    success: {
      204: z.void(),
    },
  }),
});

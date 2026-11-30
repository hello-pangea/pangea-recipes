import { z } from 'zod';
import { apiResponses, sessionQueryErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookSchema } from './recipe-book.ts';

/** Books the signed-in user belongs to. `userId` must be the signed-in user. */
export const listRecipeBooksContract = defineContract('recipe-books', {
  method: 'get',
  querystring: z.object({
    userId: z.uuidv4(),
  }),
  response: apiResponses({
    base: sessionQueryErrorResponses,
    success: {
      200: z.object({
        recipeBooks: recipeBookSchema.array(),
      }),
    },
  }),
});

import { z } from 'zod';
import { apiResponses, sessionQueryErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { recipeBookRequestSchema } from './recipe-book-request.ts';

/** For privacy, users can only list their own open requests. `userId` must be the signed-in user. */
export const listRecipeBookRequestsContract = defineContract('recipe-book-requests', {
  method: 'get',
  querystring: z.object({
    userId: z.uuidv4(),
    recipeBookId: z.uuidv4(),
  }),
  response: apiResponses({
    base: sessionQueryErrorResponses,
    success: {
      200: z.object({
        recipeBookRequests: recipeBookRequestSchema.array(),
      }),
    },
  }),
});

export type ListRecipeBookRequestsFilter = z.infer<
  typeof listRecipeBookRequestsContract.querystring
>;

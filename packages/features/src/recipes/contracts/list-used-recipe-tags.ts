import { z } from 'zod';
import { apiResponses, sessionQueryErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { tagSchema } from './tag.ts';

/** Tags on the signed-in user's recipes. `userId`, when sent, must be the signed-in user. */
export const listUsedRecipeTagsContract = defineContract('recipes/used-tags', {
  method: 'get',
  querystring: z.object({
    userId: z.uuidv4().optional(),
  }),
  response: apiResponses({
    base: sessionQueryErrorResponses,
    success: {
      200: z.object({
        tags: tagSchema.array(),
      }),
    },
  }),
});

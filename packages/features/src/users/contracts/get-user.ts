import { z } from 'zod';
import { apiResponses, sessionQueryErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { userSchema } from './user.ts';

/** Reads the signed-in user by id; any other id is forbidden. */
export const getUserContract = defineContract('users/:id', {
  method: 'get',
  params: z.object({
    id: z.uuidv4(),
  }),
  response: apiResponses({
    base: sessionQueryErrorResponses,
    success: {
      200: z.object({
        user: userSchema,
      }),
    },
  }),
});

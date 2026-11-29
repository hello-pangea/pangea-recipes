import { z } from 'zod';
import { apiResponses, optionalSessionQueryErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { userSchema } from './user.ts';

export const getSignedInUserContract = defineContract('users/signed-in-user', {
  method: 'get',
  response: apiResponses({
    base: optionalSessionQueryErrorResponses,
    success: {
      200: z.object({
        user: userSchema.nullable(),
      }),
    },
  }),
});

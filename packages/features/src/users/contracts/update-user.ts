import { z } from 'zod';
import { apiResponses, sessionMutationErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { userSchema } from './user.ts';

export const userNameSchema = z.string().trim().min(1).max(100);

/** Updates the signed-in user by id; any other id is forbidden. */
export const updateUserContract = defineContract('users/:id', {
  method: 'patch',
  params: z.object({
    id: z.uuidv4(),
  }),
  body: userSchema
    .pick({
      themePreference: true,
      unitsPreference: true,
      accentColor: true,
    })
    .extend({ name: userNameSchema })
    .partial(),
  response: apiResponses({
    base: sessionMutationErrorResponses,
    success: {
      200: z.object({
        user: userSchema,
      }),
    },
  }),
});

export type UpdateUserBody = z.infer<typeof updateUserContract.body>;

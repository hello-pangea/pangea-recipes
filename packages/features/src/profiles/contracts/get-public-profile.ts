import { z } from 'zod';
import { apiResponses, optionalSessionQueryErrorResponses } from '../../contracts/api-problem.ts';
import { defineContract } from '../../contracts/route-contracts.ts';
import { profileProblems } from './profile-problems.ts';
import { publicProfileSchema } from './public-profile.ts';

export const getPublicProfileContract = defineContract('profiles/:id', {
  method: 'get',
  params: z.object({
    id: z.uuidv4(),
  }),
  response: apiResponses({
    base: optionalSessionQueryErrorResponses,
    problems: [profileProblems.profileNotFound],
    success: {
      200: z.object({
        profile: publicProfileSchema,
      }),
    },
  }),
});

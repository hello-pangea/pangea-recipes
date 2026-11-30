import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { getPublicProfileContract, profileProblems } from '@repo/features/profiles/contracts';
import { apiProblem } from '#/lib/api-error.ts';
import { findPublicProfile } from './find-public-profile.ts';
import { serializePublicProfile } from './profile-projection.ts';

const routeTag = 'Profiles';

// oxlint-disable-next-line typescript/require-await
export const profileRoutes: FastifyPluginAsyncZod = async function (fastify) {
  const services = fastify.services;

  fastify.get(
    '/:id',
    {
      schema: {
        tags: [routeTag],
        summary: 'Get a public profile',
        security: [],
        ...getPublicProfileContract,
      },
    },
    async (request) => {
      const profile = await findPublicProfile(services, { userId: request.params.id });

      if (!profile) {
        throw apiProblem(profileProblems.profileNotFound);
      }

      return { profile: serializePublicProfile(profile) };
    },
  );
};

import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { apiProblems } from '@repo/features/contracts';
import {
  getSignedInUserContract,
  getUserContract,
  updateUserContract,
} from '@repo/features/users/contracts';
import { requireUserId, verifySession } from '#/features/auth/verify-session.ts';
import { apiProblem } from '#/lib/api-error.ts';
import { findUser } from './find-user.ts';
import { updateUser } from './update-user.ts';
import { serializeUser } from './user-projection.ts';

const routeTag = 'Users';

// oxlint-disable-next-line typescript/require-await
export const userRoutes: FastifyPluginAsyncZod = async function (fastify) {
  const services = fastify.services;

  fastify.get(
    '/signed-in-user',
    {
      schema: {
        tags: [routeTag],
        summary: 'Get currently signed in user',
        ...getSignedInUserContract,
      },
    },
    async (request) => {
      const userId = request.session?.userId;
      const user = userId ? await findUser(services, { userId }) : null;

      return { user: user ? serializeUser(user) : null };
    },
  );

  fastify.get(
    '/:id',
    {
      preHandler: fastify.auth([verifySession]),
      schema: {
        tags: [routeTag],
        summary: 'Get a user',
        ...getUserContract,
      },
    },
    async (request) => {
      const userId = requireUserId(request);

      if (request.params.id !== userId) {
        throw apiProblem(apiProblems.forbidden);
      }

      const user = await findUser(services, { userId });

      if (!user) {
        throw apiProblem(apiProblems.unauthorized);
      }

      return { user: serializeUser(user) };
    },
  );

  fastify.patch(
    '/:id',
    {
      preHandler: fastify.auth([verifySession]),
      schema: {
        tags: [routeTag],
        summary: 'Update a user',
        ...updateUserContract,
      },
    },
    async (request) => {
      const userId = requireUserId(request);

      if (request.params.id !== userId) {
        throw apiProblem(apiProblems.forbidden);
      }

      const user = await updateUser(services, { updates: request.body, userId });

      return { user: serializeUser(user) };
    },
  );
};

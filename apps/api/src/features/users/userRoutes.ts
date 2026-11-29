import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { prisma } from '@repo/database';
import { getSignedInUserContract, getUserContract, updateUserContract } from '@repo/features/users';
import { verifySession } from '#/features/auth/verify-session.ts';

const routeTag = 'Users';

// oxlint-disable-next-line typescript/require-await
export const userRoutes: FastifyPluginAsyncZod = async function (fastify) {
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
      const { id } = request.params;

      if (id !== request.session?.userId) {
        throw fastify.httpErrors.forbidden();
      }

      const user = await prisma.user.findUniqueOrThrow({
        where: {
          id: id,
        },
      });

      return {
        user: user,
      };
    },
  );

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

      if (!userId) {
        return {
          user: null,
        };
      }

      const user = await prisma.user.findUniqueOrThrow({
        where: {
          id: userId,
        },
      });

      return {
        user: user,
      };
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
      const { themePreference, unitsPreference, name, accentColor } = request.body;
      const { id } = request.params;

      if (id !== request.session?.userId) {
        throw fastify.httpErrors.forbidden();
      }

      const user = await prisma.user.update({
        where: {
          id: id,
        },
        data: {
          ...(themePreference !== undefined && { themePreference: themePreference }),
          ...(unitsPreference !== undefined && { unitsPreference: unitsPreference }),
          ...(name !== undefined && { name: name }),
          ...(accentColor !== undefined && { accentColor: accentColor }),
        },
      });

      return {
        user: user,
      };
    },
  );
};

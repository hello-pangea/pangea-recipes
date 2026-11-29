import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { prisma } from '@repo/database';
import {
  createCanonicalIngredientContract,
  deleteCanonicalIngredientContract,
  getCanonicalIngredientContract,
  listCanonicalIngredientsContract,
  updateCanonicalIngredientContract,
  type CanonicalIngredient,
} from '@repo/features/canonical-ingredients';
import { verifyIsAdmin } from '#/features/auth/verify-is-admin.ts';
import { verifySession } from '#/features/auth/verify-session.ts';
import { getFileUrl } from '#/integrations/storage.ts';

const routeTag = 'Canonical ingredients';

// oxlint-disable-next-line typescript/require-await
export const canonicalIngredientRoutes: FastifyPluginAsyncZod = async function (fastify) {
  fastify.post(
    '',
    {
      preHandler: fastify.auth([verifyIsAdmin]),
      schema: {
        tags: [routeTag],
        summary: 'Create a canonical ingredient',
        ...createCanonicalIngredientContract,
      },
    },
    async (request) => {
      const { name, iconId, aliases } = request.body;

      const canonicalIngredient = await prisma.canonicalIngredient.create({
        data: {
          name: name,
          ...(iconId && {
            icon: {
              connect: {
                id: iconId,
              },
            },
          }),
          ...(aliases &&
            aliases.length > 0 && {
              aliases: {
                createMany: {
                  data: aliases.map((alias) => ({
                    name: alias,
                  })),
                },
              },
            }),
        },
        include: {
          aliases: {
            select: {
              name: true,
            },
          },
        },
      });

      return {
        canonicalIngredient: {
          ...canonicalIngredient,
          aliases: canonicalIngredient.aliases.map((alias) => alias.name),
        },
      };
    },
  );

  fastify.get(
    '',
    {
      preHandler: fastify.auth([verifySession]),
      schema: {
        tags: [routeTag],
        summary: 'List canonical ingredients',
        ...listCanonicalIngredientsContract,
      },
    },
    async () => {
      const canonicalIngredients = await prisma.canonicalIngredient.findMany({
        where: {},
        include: {
          icon: true,
          aliases: {
            select: {
              name: true,
            },
          },
        },
      });

      const canonicalIngredientsWithIcon: CanonicalIngredient[] = await Promise.all(
        canonicalIngredients.map(async (canonicalIngredient) => {
          return {
            ...canonicalIngredient,
            icon: !canonicalIngredient.icon
              ? undefined
              : {
                  id: canonicalIngredient.icon.id,
                  url: await getFileUrl({
                    key: canonicalIngredient.icon.key,
                    public: true,
                  }),
                },
            aliases: canonicalIngredient.aliases.map((alias) => alias.name),
          };
        }),
      );

      return {
        canonicalIngredients: canonicalIngredientsWithIcon,
      };
    },
  );

  fastify.get(
    '/:id',
    {
      preHandler: fastify.auth([verifySession]),
      schema: {
        tags: [routeTag],
        summary: 'Get a canonical ingredient',
        ...getCanonicalIngredientContract,
      },
    },
    async (request) => {
      const { id } = request.params;

      const canonicalIngredient = await prisma.canonicalIngredient.findUniqueOrThrow({
        where: {
          id: id,
        },
        include: {
          icon: true,
          aliases: {
            select: {
              name: true,
            },
          },
        },
      });

      const canonicalIngredientDto: CanonicalIngredient = {
        ...canonicalIngredient,
        icon: !canonicalIngredient.icon
          ? undefined
          : {
              id: canonicalIngredient.icon.id,
              url: await getFileUrl({
                key: canonicalIngredient.icon.key,
                public: true,
              }),
            },
        aliases: canonicalIngredient.aliases.map((alias) => alias.name),
      };

      return {
        canonicalIngredient: canonicalIngredientDto,
      };
    },
  );

  fastify.patch(
    '/:id',
    {
      preHandler: fastify.auth([verifyIsAdmin]),
      schema: {
        tags: [routeTag],
        summary: 'Update a canonical ingredient',
        ...updateCanonicalIngredientContract,
      },
    },
    async (request) => {
      const { id } = request.params;
      const { name, iconId, aliases } = request.body;

      const canonicalIngredient = await prisma.canonicalIngredient.update({
        where: {
          id: id,
        },
        data: {
          ...(name !== undefined && { name: name }),
          ...(iconId && {
            icon: {
              connect: {
                id: iconId,
              },
            },
          }),
          ...(aliases && {
            aliases: {
              deleteMany: {},
              createMany: {
                data: aliases.map((alias) => ({
                  name: alias,
                })),
              },
            },
          }),
        },
        include: {
          aliases: {
            select: {
              name: true,
            },
          },
        },
      });

      return {
        canonicalIngredient: {
          ...canonicalIngredient,
          aliases: canonicalIngredient.aliases.map((alias) => alias.name),
        },
      };
    },
  );

  fastify.delete(
    '/:id',
    {
      preHandler: fastify.auth([verifyIsAdmin]),
      schema: {
        tags: [routeTag],
        summary: 'Delete a canonical ingredient',
        ...deleteCanonicalIngredientContract,
      },
    },
    async (request) => {
      const { id } = request.params;

      await prisma.canonicalIngredient.delete({
        where: {
          id: id,
        },
      });

      return null;
    },
  );
};

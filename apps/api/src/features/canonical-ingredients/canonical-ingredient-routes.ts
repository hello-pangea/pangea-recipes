import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import {
  canonicalIngredientProblems,
  createCanonicalIngredientContract,
  deleteCanonicalIngredientContract,
  getCanonicalIngredientContract,
  listCanonicalIngredientsContract,
  updateCanonicalIngredientContract,
} from '@repo/features/canonical-ingredients/contracts';
import { verifyIsAdmin } from '#/features/auth/verify-is-admin.ts';
import { verifySession } from '#/features/auth/verify-session.ts';
import { apiProblem } from '#/lib/api-error.ts';
import { serializeCanonicalIngredient } from './canonical-ingredient-projection.ts';
import { createCanonicalIngredient } from './create-canonical-ingredient.ts';
import { deleteCanonicalIngredient } from './delete-canonical-ingredient.ts';
import { findCanonicalIngredient } from './find-canonical-ingredient.ts';
import { listCanonicalIngredients } from './list-canonical-ingredients.ts';
import { updateCanonicalIngredient } from './update-canonical-ingredient.ts';

const routeTag = 'Canonical ingredients';

// oxlint-disable-next-line typescript/require-await
export const canonicalIngredientRoutes: FastifyPluginAsyncZod = async function (fastify) {
  const services = fastify.services;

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
    async (request, reply) => {
      const result = await createCanonicalIngredient(services, { input: request.body });

      if (result.kind === 'icon-not-found') {
        throw apiProblem(canonicalIngredientProblems.iconNotFound);
      }
      if (result.kind === 'name-taken') {
        throw apiProblem(canonicalIngredientProblems.nameTaken);
      }

      return reply.code(201).send({
        canonicalIngredient: await serializeCanonicalIngredient(
          services,
          result.canonicalIngredient,
        ),
      });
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
      const rows = await listCanonicalIngredients(services);

      return {
        canonicalIngredients: await Promise.all(
          rows.map((row) => serializeCanonicalIngredient(services, row)),
        ),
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
      const row = await findCanonicalIngredient(services, {
        canonicalIngredientId: request.params.id,
      });

      if (!row) {
        throw apiProblem(canonicalIngredientProblems.canonicalIngredientNotFound);
      }

      return { canonicalIngredient: await serializeCanonicalIngredient(services, row) };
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
      const result = await updateCanonicalIngredient(services, {
        canonicalIngredientId: request.params.id,
        updates: request.body,
      });

      if (result.kind === 'not-found') {
        throw apiProblem(canonicalIngredientProblems.canonicalIngredientNotFound);
      }
      if (result.kind === 'icon-not-found') {
        throw apiProblem(canonicalIngredientProblems.iconNotFound);
      }
      if (result.kind === 'name-taken') {
        throw apiProblem(canonicalIngredientProblems.nameTaken);
      }

      return {
        canonicalIngredient: await serializeCanonicalIngredient(
          services,
          result.canonicalIngredient,
        ),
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
    async (request, reply) => {
      const deleted = await deleteCanonicalIngredient(services, {
        canonicalIngredientId: request.params.id,
      });

      if (!deleted) {
        throw apiProblem(canonicalIngredientProblems.canonicalIngredientNotFound);
      }

      return reply.code(204).send();
    },
  );
};

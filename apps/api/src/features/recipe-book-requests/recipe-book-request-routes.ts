import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { apiProblems } from '@repo/features/contracts';
import {
  acceptRecipeBookRequestContract,
  declineRecipeBookRequestContract,
  listRecipeBookRequestsContract,
  recipeBookRequestProblems,
  requestAccessToRecipeBookContract,
} from '@repo/features/recipe-book-requests/contracts';
import { recipeBookProblems } from '@repo/features/recipe-books/contracts';
import { requireUserId, verifySession } from '#/features/auth/verify-session.ts';
import { apiProblem } from '#/lib/api-error.ts';
import { listRecipeBookRequests } from './list-recipe-book-requests.ts';
import { requestAccessToRecipeBook } from './request-access-to-recipe-book.ts';
import { resolveRecipeBookRequest } from './resolve-recipe-book-request.ts';

const routeTag = 'Recipe book requests';

function resolutionProblem(kind: 'request-not-found' | 'editor-required' | 'owner-required') {
  switch (kind) {
    case 'request-not-found': {
      return apiProblem(recipeBookRequestProblems.requestNotFound);
    }
    case 'editor-required': {
      return apiProblem(recipeBookProblems.editorRequired);
    }
    case 'owner-required': {
      return apiProblem(recipeBookProblems.ownerRequired);
    }
  }
}

// oxlint-disable-next-line typescript/require-await
export const recipeBookRequestRoutes: FastifyPluginAsyncZod = async function (fastify) {
  const services = fastify.services;
  const authenticated = { preHandler: fastify.auth([verifySession]) };

  fastify.post(
    '',
    {
      ...authenticated,
      schema: {
        tags: [routeTag],
        summary: 'Request access to a recipe book',
        ...requestAccessToRecipeBookContract,
      },
    },
    async (request, reply) => {
      const result = await requestAccessToRecipeBook(services, {
        recipeBookId: request.body.recipeBookId,
        userId: requireUserId(request),
      });

      switch (result.kind) {
        case 'requested': {
          return reply.code(204).send();
        }
        case 'not-found': {
          throw apiProblem(recipeBookProblems.recipeBookNotFound);
        }
        case 'already-member': {
          throw apiProblem(recipeBookRequestProblems.alreadyMember);
        }
        case 'already-requested': {
          throw apiProblem(recipeBookRequestProblems.alreadyRequested);
        }
      }
    },
  );

  fastify.get(
    '',
    {
      ...authenticated,
      schema: {
        tags: [routeTag],
        summary: "List the signed-in user's open requests for a recipe book",
        ...listRecipeBookRequestsContract,
      },
    },
    async (request) => {
      const userId = requireUserId(request);

      if (request.query.userId !== userId) {
        throw apiProblem(apiProblems.forbidden);
      }

      return {
        recipeBookRequests: await listRecipeBookRequests(services, {
          recipeBookId: request.query.recipeBookId,
          userId,
        }),
      };
    },
  );

  fastify.post(
    '/:id/accept',
    {
      ...authenticated,
      schema: {
        tags: [routeTag],
        summary: 'Accept a request to join a recipe book',
        ...acceptRecipeBookRequestContract,
      },
    },
    async (request, reply) => {
      const result = await resolveRecipeBookRequest(services, {
        decision: { kind: 'accept', role: request.body.role },
        requestId: request.params.id,
        userId: requireUserId(request),
      });

      if (result.kind !== 'resolved') throw resolutionProblem(result.kind);

      return reply.code(204).send();
    },
  );

  fastify.post(
    '/:id/decline',
    {
      ...authenticated,
      schema: {
        tags: [routeTag],
        summary: 'Decline a request to join a recipe book',
        ...declineRecipeBookRequestContract,
      },
    },
    async (request, reply) => {
      const result = await resolveRecipeBookRequest(services, {
        decision: { kind: 'decline' },
        requestId: request.params.id,
        userId: requireUserId(request),
      });

      if (result.kind !== 'resolved') throw resolutionProblem(result.kind);

      return reply.code(204).send();
    },
  );
};

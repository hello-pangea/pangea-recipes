import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { apiProblems } from '@repo/features/contracts';
import {
  importRecipeContract,
  importRecipeQuickContract,
  listRecipeImportsContract,
  recipeImportProblems,
} from '@repo/features/recipe-imports/contracts';
import * as Sentry from '@sentry/node';
import { requireUserId, verifySession } from '#/features/auth/verify-session.ts';
import { apiProblem } from '#/lib/api-error.ts';
import { completeQuickImport } from './complete-quick-import.ts';
import { importRecipe } from './import-recipe.ts';
import { listRecipeImports } from './list-recipe-imports.ts';
import { startQuickImport } from './start-quick-import.ts';

const routeTag = 'Recipe imports';

// oxlint-disable-next-line typescript/require-await
export const recipeImportRoutes: FastifyPluginAsyncZod = async function (fastify) {
  const services = fastify.services;
  const authenticated = { preHandler: fastify.auth([verifySession]) };

  fastify.post(
    '',
    {
      ...authenticated,
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
      schema: { tags: [routeTag], summary: 'Import a recipe from a url', ...importRecipeContract },
    },
    async (request) => {
      const result = await importRecipe(services, { url: request.body.url });

      switch (result.kind) {
        case 'imported': {
          return { websitePageId: result.websitePageId, recipe: result.recipe };
        }
        case 'invalid-url': {
          throw apiProblem(recipeImportProblems.invalidUrl);
        }
        case 'page-blocked': {
          throw apiProblem(recipeImportProblems.pageBlocked);
        }
      }
    },
  );

  fastify.post(
    '/quick',
    {
      ...authenticated,
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
      schema: {
        tags: [routeTag],
        summary: "Import a recipe from a url (don't await parsing)",
        ...importRecipeQuickContract,
      },
    },
    async (request, reply) => {
      const userId = requireUserId(request);
      const { url } = request.body;
      const started = await startQuickImport(services, { url, userId });

      if (started.kind === 'invalid-url') {
        throw apiProblem(recipeImportProblems.invalidUrl);
      }

      await reply.code(202).send({ recipeImportId: started.recipeImportId });

      const completed = await completeQuickImport(services, {
        recipeImportId: started.recipeImportId,
        url,
        userId,
      });
      if (completed.kind === 'failed') {
        Sentry.captureException(completed.error);
        request.log.error({ err: completed.error }, 'Quick recipe import failed');
      }

      return reply;
    },
  );

  fastify.get(
    '',
    {
      ...authenticated,
      schema: { tags: [routeTag], summary: 'List recipe imports', ...listRecipeImportsContract },
    },
    async (request) => {
      const userId = requireUserId(request);

      if (request.query.userId !== userId) {
        throw apiProblem(apiProblems.forbidden);
      }

      return {
        recipeImports: await listRecipeImports(services, { status: request.query.status, userId }),
      };
    },
  );
};

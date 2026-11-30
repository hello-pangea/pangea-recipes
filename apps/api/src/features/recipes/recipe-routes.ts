import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { apiProblems } from '@repo/features/contracts';
import { recipeBookProblems } from '@repo/features/recipe-books/contracts';
import {
  createRecipeContract,
  deleteRecipeContract,
  getRecipeContract,
  listRecipesContract,
  listUsedRecipeTagsContract,
  recipeProblems,
  updateRecipeContract,
} from '@repo/features/recipes/contracts';
import { requireUserId, verifySession } from '#/features/auth/verify-session.ts';
import { apiProblem } from '#/lib/api-error.ts';
import { createRecipe } from './create-recipe.ts';
import { deleteRecipe } from './delete-recipe.ts';
import { findRecipe } from './find-recipe.ts';
import { listRecipes } from './list-recipes.ts';
import { listUsedRecipeTags } from './list-used-recipe-tags.ts';
import { serializeRecipe, serializeRecipeSummary } from './recipe-projection.ts';
import { updateRecipe } from './update-recipe.ts';

const routeTag = 'Recipes';

// oxlint-disable-next-line typescript/require-await
export const recipeRoutes: FastifyPluginAsyncZod = async function (fastify) {
  const services = fastify.services;
  const authenticated = { preHandler: fastify.auth([verifySession]) };

  fastify.post(
    '',
    {
      ...authenticated,
      schema: { tags: [routeTag], summary: 'Create a recipe', ...createRecipeContract },
    },
    async (request, reply) => {
      const result = await createRecipe(services, {
        input: request.body,
        userId: requireUserId(request),
      });

      switch (result.kind) {
        case 'created': {
          return reply.code(201).send({ recipe: await serializeRecipe(services, result.recipe) });
        }
        case 'linked-recipe-invalid': {
          throw apiProblem(recipeProblems.linkedRecipeInvalid);
        }
        case 'tag-not-found': {
          throw apiProblem(recipeProblems.tagNotFound);
        }
      }
    },
  );

  fastify.get(
    '',
    {
      ...authenticated,
      schema: { tags: [routeTag], summary: 'List recipes', ...listRecipesContract },
    },
    async (request) => {
      const userId = requireUserId(request);
      const { recipeBookId, userId: ownerId } = request.query;

      if (ownerId !== undefined && ownerId !== userId) {
        throw apiProblem(apiProblems.forbidden);
      }

      const result = await listRecipes(services, { recipeBookId, userId });

      if (result.kind === 'book-not-found') {
        throw apiProblem(recipeBookProblems.recipeBookNotFound);
      }

      return {
        recipes: await Promise.all(
          result.recipes.map((recipe) => serializeRecipeSummary(services, recipe)),
        ),
      };
    },
  );

  fastify.get(
    '/used-tags',
    {
      ...authenticated,
      schema: { tags: [routeTag], summary: 'List used recipe tags', ...listUsedRecipeTagsContract },
    },
    async (request) => {
      const userId = requireUserId(request);

      if (request.query.userId !== undefined && request.query.userId !== userId) {
        throw apiProblem(apiProblems.forbidden);
      }

      return { tags: await listUsedRecipeTags(services, { userId }) };
    },
  );

  fastify.get(
    '/:id',
    {
      schema: { tags: [routeTag], summary: 'Get a recipe', ...getRecipeContract },
    },
    async (request) => {
      const recipe = await findRecipe(services, { recipeId: request.params.id });

      if (!recipe) {
        throw apiProblem(recipeProblems.recipeNotFound);
      }

      return { recipe: await serializeRecipe(services, recipe) };
    },
  );

  fastify.patch(
    '/:id',
    {
      ...authenticated,
      schema: { tags: [routeTag], summary: 'Update a recipe', ...updateRecipeContract },
    },
    async (request) => {
      const result = await updateRecipe(services, {
        recipeId: request.params.id,
        updates: request.body,
        userId: requireUserId(request),
      });

      switch (result.kind) {
        case 'updated': {
          return { recipe: await serializeRecipe(services, result.recipe) };
        }
        case 'not-found': {
          throw apiProblem(recipeProblems.recipeNotFound);
        }
        case 'owner-required': {
          throw apiProblem(recipeProblems.recipeOwnerRequired);
        }
        case 'linked-recipe-invalid': {
          throw apiProblem(recipeProblems.linkedRecipeInvalid);
        }
        case 'tag-not-found': {
          throw apiProblem(recipeProblems.tagNotFound);
        }
      }
    },
  );

  fastify.delete(
    '/:id',
    {
      ...authenticated,
      schema: { tags: [routeTag], summary: 'Delete a recipe', ...deleteRecipeContract },
    },
    async (request, reply) => {
      const result = await deleteRecipe(services, {
        recipeId: request.params.id,
        userId: requireUserId(request),
      });

      switch (result.kind) {
        case 'deleted': {
          return reply.code(204).send();
        }
        case 'not-found': {
          throw apiProblem(recipeProblems.recipeNotFound);
        }
        case 'owner-required': {
          throw apiProblem(recipeProblems.recipeOwnerRequired);
        }
      }
    },
  );
};

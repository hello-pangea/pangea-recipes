import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { z } from 'zod';
import { authRoutes } from '#/features/auth/auth-routes.ts';
import { canonicalIngredientRoutes } from '#/features/canonical-ingredients/canonical-ingredient-routes.ts';
import { imageRoutes } from '#/features/images/image-routes.ts';
import { profileRoutes } from '#/features/profiles/profile-routes.ts';
import { recipeBookRequestRoutes } from '#/features/recipe-book-requests/recipe-book-request-routes.ts';
import { recipeBookRoutes } from '#/features/recipe-books/recipe-book-routes.ts';
import { recipeImportRoutes } from '#/features/recipe-imports/recipe-import-routes.ts';
import { recipeRoutes } from '#/features/recipes/recipe-routes.ts';
import { userRoutes } from '#/features/users/user-routes.ts';

export const routes: FastifyPluginAsyncZod = async function (fastify) {
  await fastify.register(canonicalIngredientRoutes, {
    prefix: '/canonical-ingredients',
  });
  await fastify.register(profileRoutes, { prefix: '/profiles' });
  await fastify.register(recipeRoutes, { prefix: '/recipes' });
  await fastify.register(recipeBookRoutes, { prefix: '/recipe-books' });
  await fastify.register(recipeImportRoutes, { prefix: '/recipe-imports' });
  await fastify.register(recipeBookRequestRoutes, {
    prefix: '/recipe-book-requests',
  });
  await fastify.register(imageRoutes, { prefix: '/images' });
  await fastify.register(userRoutes, { prefix: '/users' });
  await fastify.register(authRoutes);

  fastify.get(
    '/health',
    {
      schema: {
        tags: ['Developer'],
        summary: 'Health check',
        response: { 200: z.object({ status: z.literal('ok') }) },
      },
    },
    () => ({ status: 'ok' as const }),
  );

  fastify.get(
    '/openapi-spec',
    {
      schema: {
        tags: ['Developer'],
        summary: 'Get OpenAPI spec (json)',
      },
    },
    () => {
      return fastify.swagger();
    },
  );
};

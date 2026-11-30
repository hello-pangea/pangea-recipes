import { getRecipeQueryOptions } from '@repo/features/recipes/client';
import { createFileRoute } from '@tanstack/react-router';
import { SharedRecipePage } from '#/features/recipes/SharedRecipePage';
import { seo } from '#/utils/seo';

export const Route = createFileRoute('/app/shared-recipes/$recipeId')({
  loader: async ({ context: { queryClient }, params: { recipeId } }) => {
    const recipe = await queryClient.query({
      ...getRecipeQueryOptions(recipeId),
      staleTime: 'static',
    });

    return {
      recipe,
    };
  },
  component: SharedRecipePage,
  head: ({ loaderData }) => ({
    meta: [
      ...seo({
        title: loaderData?.recipe.name ?? 'Recipe',
      }),
    ],
  }),
});

import { getRecipeQueryOptions } from '@repo/features/recipes/client';
import { createFileRoute } from '@tanstack/react-router';
import { RecipePage } from '#/features/recipes/RecipePage';

export const Route = createFileRoute('/app/_auth/recipes/$recipeId')({
  loader: ({ context: { queryClient }, params: { recipeId } }) => {
    return queryClient.query({ ...getRecipeQueryOptions(recipeId), staleTime: 'static' });
  },
  component: RecipePage,
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.name || 'Recipe',
      },
    ],
  }),
});

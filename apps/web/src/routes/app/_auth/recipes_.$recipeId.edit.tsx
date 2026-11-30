import { getRecipeQueryOptions } from '@repo/features/recipes/client';
import { createFileRoute } from '@tanstack/react-router';
import { EditRecipePage } from '#/features/recipes/edit-recipe/EditRecipePage';

export const Route = createFileRoute('/app/_auth/recipes_/$recipeId/edit')({
  loader: ({ context: { queryClient }, params: { recipeId } }) => {
    return queryClient.query({ ...getRecipeQueryOptions(recipeId), staleTime: 'static' });
  },
  component: EditRecipePage,
  head: ({ loaderData }) => ({
    meta: [
      {
        title: `Edit ${loaderData?.name ?? 'recipe'}`,
      },
    ],
  }),
});

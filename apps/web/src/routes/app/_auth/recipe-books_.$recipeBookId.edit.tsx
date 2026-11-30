import { getRecipeBookQueryOptions } from '@repo/features/recipe-books/client';
import { createFileRoute } from '@tanstack/react-router';
import { EditRecipeBookPage } from '#/features/recipe-books/EditRecipeBookPage';

export const Route = createFileRoute('/app/_auth/recipe-books_/$recipeBookId/edit')({
  loader: ({ context: { queryClient }, params: { recipeBookId } }) => {
    return queryClient.query({ ...getRecipeBookQueryOptions(recipeBookId), staleTime: 'static' });
  },
  component: EditRecipeBookPage,
});

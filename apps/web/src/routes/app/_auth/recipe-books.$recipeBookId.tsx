import { getRecipeBookQueryOptions } from '@repo/features/recipe-books/client';
import { createFileRoute, ErrorComponent } from '@tanstack/react-router';
import { HTTPError } from 'ky';
import { RecipeBookPage } from '#/features/recipe-books/RecipeBookPage';
import { RequestAccessToRecipeBookPage } from '#/features/recipe-books/RequestAccessToRecipeBookPage';

export const Route = createFileRoute('/app/_auth/recipe-books/$recipeBookId')({
  loader: ({ context: { queryClient }, params: { recipeBookId } }) => {
    return queryClient.query({ ...getRecipeBookQueryOptions(recipeBookId), staleTime: 'static' });
  },
  component: RecipeBookPage,
  errorComponent: ({ error }) => {
    if (error instanceof HTTPError) {
      if (error.response.status === 403) {
        return <RequestAccessToRecipeBookPage />;
      }
    }

    return <ErrorComponent error={error} />;
  },
});

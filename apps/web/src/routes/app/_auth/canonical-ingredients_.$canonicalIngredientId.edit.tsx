import { getCanonicalIngredientQueryOptions } from '@repo/features/canonical-ingredients/client';
import { createFileRoute } from '@tanstack/react-router';
import { EditCanonicalIngredientPage } from '#/features/canonical-ingredients/EditCanonicalIngredientPage';

export const Route = createFileRoute(
  '/app/_auth/canonical-ingredients_/$canonicalIngredientId/edit',
)({
  loader: ({ context: { queryClient }, params: { canonicalIngredientId } }) => {
    return queryClient.query({
      ...getCanonicalIngredientQueryOptions(canonicalIngredientId),
      staleTime: 'static',
    });
  },
  component: EditCanonicalIngredientPage,
});

import { queryOptions } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import { getRecipeContract } from '../contracts/get-recipe.ts';
import { recipeKeys } from './query-keys.ts';

const getRecipe = makeRequest(getRecipeContract, {
  select: (res) => res.recipe,
});

export function getRecipeQueryOptions(recipeId: string) {
  return queryOptions({
    queryKey: recipeKeys.detail(recipeId),
    queryFn: ({ signal }) => getRecipe({ params: { id: recipeId }, ky: { signal } }),
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

import { queryOptions } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import { listRecipesContract, type ListRecipesFilter } from '../contracts/list-recipes.ts';
import { recipeKeys } from './query-keys.ts';

const listRecipes = makeRequest(listRecipesContract, {
  select: (res) => res.recipes,
});

export function listRecipesQueryOptions(filter: ListRecipesFilter) {
  return queryOptions({
    queryKey: recipeKeys.list(filter),
    queryFn: ({ signal }) => listRecipes({ querystring: filter, ky: { signal } }),
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

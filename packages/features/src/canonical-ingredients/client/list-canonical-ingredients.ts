import { queryOptions } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import { listCanonicalIngredientsContract } from '../contracts/list-canonical-ingredients.ts';
import { canonicalIngredientKeys } from './query-keys.ts';

const listCanonicalIngredients = makeRequest(listCanonicalIngredientsContract, {
  select: (res) => res.canonicalIngredients,
});

export function listCanonicalIngredientsQueryOptions() {
  return queryOptions({
    queryKey: canonicalIngredientKeys.list(),
    queryFn: ({ signal }) => listCanonicalIngredients({ ky: { signal } }),
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

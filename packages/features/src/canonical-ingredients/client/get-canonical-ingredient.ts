import { queryOptions } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import { getCanonicalIngredientContract } from '../contracts/get-canonical-ingredient.ts';
import { canonicalIngredientKeys } from './query-keys.ts';

const getCanonicalIngredient = makeRequest(getCanonicalIngredientContract, {
  select: (res) => res.canonicalIngredient,
});

export function getCanonicalIngredientQueryOptions(canonicalIngredientId: string) {
  return queryOptions({
    queryKey: canonicalIngredientKeys.detail(canonicalIngredientId),
    queryFn: ({ signal }) =>
      getCanonicalIngredient({ params: { id: canonicalIngredientId }, ky: { signal } }),
  });
}

import { queryOptions } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import { getRecipeBookContract } from '../contracts/get-recipe-book.ts';
import { recipeBookKeys } from './query-keys.ts';

const getRecipeBook = makeRequest(getRecipeBookContract, { select: (res) => res.recipeBook });

export function getRecipeBookQueryOptions(recipeBookId: string) {
  return queryOptions({
    queryKey: recipeBookKeys.detail(recipeBookId),
    queryFn: ({ signal }) => getRecipeBook({ params: { id: recipeBookId }, ky: { signal } }),
  });
}

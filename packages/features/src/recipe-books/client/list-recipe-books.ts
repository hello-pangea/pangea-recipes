import { queryOptions } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import { listRecipeBooksContract } from '../contracts/list-recipe-books.ts';
import { recipeBookKeys } from './query-keys.ts';

const listRecipeBooks = makeRequest(listRecipeBooksContract, { select: (res) => res.recipeBooks });

export function listRecipeBooksQueryOptions(filter: { userId: string }) {
  return queryOptions({
    queryKey: recipeBookKeys.list(filter),
    queryFn: ({ signal }) => listRecipeBooks({ querystring: filter, ky: { signal } }),
  });
}

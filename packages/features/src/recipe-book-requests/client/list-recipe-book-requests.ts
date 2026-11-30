import { queryOptions } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import {
  listRecipeBookRequestsContract,
  type ListRecipeBookRequestsFilter,
} from '../contracts/list-recipe-book-requests.ts';
import { recipeBookRequestKeys } from './query-keys.ts';

const listRecipeBookRequests = makeRequest(listRecipeBookRequestsContract, {
  select: (res) => res.recipeBookRequests,
});

export function listRecipeBookRequestsQueryOptions(filter: ListRecipeBookRequestsFilter) {
  return queryOptions({
    queryKey: recipeBookRequestKeys.list(filter),
    queryFn: ({ signal }) => listRecipeBookRequests({ querystring: filter, ky: { signal } }),
  });
}

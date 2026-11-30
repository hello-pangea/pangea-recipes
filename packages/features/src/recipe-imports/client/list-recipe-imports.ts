import { queryOptions } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import {
  listRecipeImportsContract,
  type ListRecipeImportsFilter,
} from '../contracts/list-recipe-imports.ts';
import { recipeImportKeys } from './query-keys.ts';

const listRecipeImports = makeRequest(listRecipeImportsContract, {
  select: (res) => res.recipeImports,
});

export function listRecipeImportsQueryOptions(filter: ListRecipeImportsFilter) {
  return queryOptions({
    queryKey: recipeImportKeys.list(filter),
    queryFn: ({ signal }) => listRecipeImports({ querystring: filter, ky: { signal } }),
  });
}

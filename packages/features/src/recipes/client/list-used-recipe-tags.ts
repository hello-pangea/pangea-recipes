import { queryOptions } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import { listUsedRecipeTagsContract } from '../contracts/list-used-recipe-tags.ts';
import { recipeKeys } from './query-keys.ts';

const listUsedRecipeTags = makeRequest(listUsedRecipeTagsContract, {
  select: (res) => res.tags,
});

export function listUsedRecipeTagsQueryOptions({ userId }: { userId: string }) {
  return queryOptions({
    queryKey: recipeKeys.usedTags(userId),
    queryFn: ({ signal }) => listUsedRecipeTags({ querystring: { userId }, ky: { signal } }),
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

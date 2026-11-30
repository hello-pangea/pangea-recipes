import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { makeRequest } from '../../lib/request.ts';
import { defineContract } from '../../lib/routeContracts.ts';
import { tagSchema } from '../contracts/tag.ts';

export const getUsedRecipeTagsContract = defineContract('recipes/used-tags', {
  method: 'get',
  querystring: z.object({
    userId: z.uuidv4().optional(),
  }),
  response: {
    200: z.object({
      tags: tagSchema.array(),
    }),
  },
});

const getUsedRecipeTags = makeRequest(getUsedRecipeTagsContract, {
  select: (res) => res.tags,
});

export function getUsedRecipeTagsQueryOptions(filter: { userId: string }) {
  return queryOptions({
    queryKey: ['used_recipe_tags', filter],
    queryFn: () => getUsedRecipeTags({ querystring: filter }),
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

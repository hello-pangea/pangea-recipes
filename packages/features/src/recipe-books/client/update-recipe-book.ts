import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { updateRecipeBookContract } from '../contracts/update-recipe-book.ts';
import { cacheRecipeBook } from './cache.ts';
import { recipeBookKeys } from './query-keys.ts';

const updateRecipeBook = makeRequest(updateRecipeBookContract, { select: (res) => res.recipeBook });

export function updateRecipeBookMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof updateRecipeBook>,
) {
  return mutationOptions({
    mutationKey: recipeBookKeys.mutations.update,
    ...config,
    mutationFn: updateRecipeBook,
    onSuccess: async (data, variables, ...rest) => {
      cacheRecipeBook(queryClient, data);
      await config?.onSuccess?.(data, variables, ...rest);
    },
  });
}

export function useUpdateRecipeBook(config?: MutationConfig<typeof updateRecipeBook>) {
  return useMutation(updateRecipeBookMutationOptions(useQueryClient(), config));
}

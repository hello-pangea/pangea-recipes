import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { createRecipeBookContract } from '../contracts/create-recipe-book.ts';
import { cacheRecipeBook } from './cache.ts';
import { recipeBookKeys } from './query-keys.ts';

const createRecipeBook = makeRequest(createRecipeBookContract, { select: (res) => res.recipeBook });

export function createRecipeBookMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof createRecipeBook>,
) {
  return mutationOptions({
    mutationKey: recipeBookKeys.mutations.create,
    ...config,
    mutationFn: createRecipeBook,
    onSuccess: async (data, variables, ...rest) => {
      cacheRecipeBook(queryClient, data);
      await config?.onSuccess?.(data, variables, ...rest);
    },
  });
}

export function useCreateRecipeBook(config?: MutationConfig<typeof createRecipeBook>) {
  return useMutation(createRecipeBookMutationOptions(useQueryClient(), config));
}

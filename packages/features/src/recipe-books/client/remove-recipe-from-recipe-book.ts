import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { removeRecipeFromRecipeBookContract } from '../contracts/remove-recipe-from-recipe-book.ts';
import { cacheRecipeBook, invalidateRecipeBookContents } from './cache.ts';
import { recipeBookKeys } from './query-keys.ts';

const removeRecipeFromRecipeBook = makeRequest(removeRecipeFromRecipeBookContract, {
  select: (res) => res.recipeBook,
});

export function removeRecipeFromRecipeBookMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof removeRecipeFromRecipeBook>,
) {
  return mutationOptions({
    mutationKey: recipeBookKeys.mutations.removeRecipe,
    ...config,
    mutationFn: removeRecipeFromRecipeBook,
    onSuccess: async (data, variables, ...rest) => {
      cacheRecipeBook(queryClient, data);
      invalidateRecipeBookContents(queryClient, variables.params.recipeId);
      await config?.onSuccess?.(data, variables, ...rest);
    },
  });
}

export function useRemoveRecipeFromRecipeBook(
  config?: MutationConfig<typeof removeRecipeFromRecipeBook>,
) {
  return useMutation(removeRecipeFromRecipeBookMutationOptions(useQueryClient(), config));
}

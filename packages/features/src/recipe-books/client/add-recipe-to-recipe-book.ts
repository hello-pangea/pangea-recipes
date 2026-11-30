import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { addRecipeToRecipeBookContract } from '../contracts/add-recipe-to-recipe-book.ts';
import { cacheRecipeBook, invalidateRecipeBookContents } from './cache.ts';
import { recipeBookKeys } from './query-keys.ts';

const addRecipeToRecipeBook = makeRequest(addRecipeToRecipeBookContract, {
  select: (res) => res.recipeBook,
});

export function addRecipeToRecipeBookMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof addRecipeToRecipeBook>,
) {
  return mutationOptions({
    mutationKey: recipeBookKeys.mutations.addRecipe,
    ...config,
    mutationFn: addRecipeToRecipeBook,
    onSuccess: async (data, variables, ...rest) => {
      cacheRecipeBook(queryClient, data);
      invalidateRecipeBookContents(queryClient, variables.body.recipeId);
      await config?.onSuccess?.(data, variables, ...rest);
    },
  });
}

export function useAddRecipeToRecipeBook(config?: MutationConfig<typeof addRecipeToRecipeBook>) {
  return useMutation(addRecipeToRecipeBookMutationOptions(useQueryClient(), config));
}

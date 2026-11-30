import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { usePendingMutationVariables } from '../../client/pending-mutations.ts';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { deleteRecipeContract } from '../contracts/delete-recipe.ts';
import { removeRecipeFromCache } from './cache.ts';
import { recipeKeys } from './query-keys.ts';

const deleteRecipe = makeRequest(deleteRecipeContract);

export function deleteRecipeMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof deleteRecipe>,
) {
  return mutationOptions({
    mutationKey: recipeKeys.mutations.delete,
    ...config,
    mutationFn: deleteRecipe,
    onSuccess: async (data, variables, ...rest) => {
      removeRecipeFromCache(queryClient, variables.params.id);
      await config?.onSuccess?.(data, variables, ...rest);
    },
  });
}

export function useDeleteRecipe(config?: MutationConfig<typeof deleteRecipe>) {
  return useMutation(deleteRecipeMutationOptions(useQueryClient(), config));
}

/** Ids of recipes being deleted, so lists can hide them before the server confirms. */
export function usePendingRecipeDeletions() {
  const pending = usePendingMutationVariables(deleteRecipeMutationOptions(useQueryClient()));
  return new Set(pending.map((variables) => variables.params.id));
}

import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { updateRecipeContract } from '../contracts/update-recipe.ts';
import { cacheRecipe } from './cache.ts';
import { recipeKeys } from './query-keys.ts';

const updateRecipe = makeRequest(updateRecipeContract, { select: (res) => res.recipe });

export function updateRecipeMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof updateRecipe>,
) {
  return mutationOptions({
    mutationKey: recipeKeys.mutations.update,
    ...config,
    mutationFn: updateRecipe,
    onSuccess: async (recipe, ...args) => {
      cacheRecipe(queryClient, recipe);
      await config?.onSuccess?.(recipe, ...args);
    },
  });
}

export function useUpdateRecipe(config?: MutationConfig<typeof updateRecipe>) {
  return useMutation(updateRecipeMutationOptions(useQueryClient(), config));
}

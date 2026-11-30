import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { createRecipeContract } from '../contracts/create-recipe.ts';
import { cacheRecipe } from './cache.ts';
import { recipeKeys } from './query-keys.ts';

const createRecipe = makeRequest(createRecipeContract, { select: (res) => res.recipe });

export function createRecipeMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof createRecipe>,
) {
  return mutationOptions({
    mutationKey: recipeKeys.mutations.create,
    ...config,
    mutationFn: createRecipe,
    onSuccess: async (recipe, ...args) => {
      cacheRecipe(queryClient, recipe);
      await config?.onSuccess?.(recipe, ...args);
    },
  });
}

export function useCreateRecipe(config?: MutationConfig<typeof createRecipe>) {
  return useMutation(createRecipeMutationOptions(useQueryClient(), config));
}

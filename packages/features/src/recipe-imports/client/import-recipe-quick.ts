import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { importRecipeQuickContract } from '../contracts/import-recipe-quick.ts';
import { recipeImportKeys } from './query-keys.ts';

const importRecipeQuick = makeRequest(importRecipeQuickContract);

export function importRecipeQuickMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof importRecipeQuick>,
) {
  return mutationOptions({
    mutationKey: recipeImportKeys.mutations.importQuick,
    ...config,
    mutationFn: importRecipeQuick,
    onSuccess: async (...args) => {
      void queryClient.invalidateQueries({ queryKey: recipeImportKeys.all });
      await config?.onSuccess?.(...args);
    },
  });
}

export function useImportRecipeQuick(config?: MutationConfig<typeof importRecipeQuick>) {
  return useMutation(importRecipeQuickMutationOptions(useQueryClient(), config));
}

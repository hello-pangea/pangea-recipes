import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { recipeBookKeys } from '../../recipe-books/client/query-keys.ts';
import { acceptRecipeBookRequestContract } from '../contracts/accept-recipe-book-request.ts';
import { recipeBookRequestKeys } from './query-keys.ts';

const acceptRecipeBookRequest = makeRequest(acceptRecipeBookRequestContract);

export function acceptRecipeBookRequestMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof acceptRecipeBookRequest>,
) {
  return mutationOptions({
    mutationKey: recipeBookRequestKeys.mutations.accept,
    ...config,
    mutationFn: acceptRecipeBookRequest,
    onSuccess: async (...args) => {
      void queryClient.invalidateQueries({ queryKey: recipeBookRequestKeys.all });
      void queryClient.invalidateQueries({ queryKey: recipeBookKeys.all });
      await config?.onSuccess?.(...args);
    },
  });
}

export function useAcceptRecipeBookRequest(
  config?: MutationConfig<typeof acceptRecipeBookRequest>,
) {
  return useMutation(acceptRecipeBookRequestMutationOptions(useQueryClient(), config));
}

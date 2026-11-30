import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { recipeBookKeys } from '../../recipe-books/client/query-keys.ts';
import { declineRecipeBookRequestContract } from '../contracts/decline-recipe-book-request.ts';
import { recipeBookRequestKeys } from './query-keys.ts';

const declineRecipeBookRequest = makeRequest(declineRecipeBookRequestContract);

export function declineRecipeBookRequestMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof declineRecipeBookRequest>,
) {
  return mutationOptions({
    mutationKey: recipeBookRequestKeys.mutations.decline,
    ...config,
    mutationFn: declineRecipeBookRequest,
    onSuccess: async (...args) => {
      void queryClient.invalidateQueries({ queryKey: recipeBookRequestKeys.all });
      void queryClient.invalidateQueries({ queryKey: recipeBookKeys.all });
      await config?.onSuccess?.(...args);
    },
  });
}

export function useDeclineRecipeBookRequest(
  config?: MutationConfig<typeof declineRecipeBookRequest>,
) {
  return useMutation(declineRecipeBookRequestMutationOptions(useQueryClient(), config));
}

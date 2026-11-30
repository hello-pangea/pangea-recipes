import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { recipeBookKeys } from '../../recipe-books/client/query-keys.ts';
import { requestAccessToRecipeBookContract } from '../contracts/request-access-to-recipe-book.ts';
import { recipeBookRequestKeys } from './query-keys.ts';

const requestAccessToRecipeBook = makeRequest(requestAccessToRecipeBookContract);

export function requestAccessToRecipeBookMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof requestAccessToRecipeBook>,
) {
  return mutationOptions({
    mutationKey: recipeBookRequestKeys.mutations.request,
    ...config,
    mutationFn: requestAccessToRecipeBook,
    onSuccess: async (...args) => {
      void queryClient.invalidateQueries({ queryKey: recipeBookRequestKeys.all });
      void queryClient.invalidateQueries({ queryKey: recipeBookKeys.all });
      await config?.onSuccess?.(...args);
    },
  });
}

export function useRequestAccessToRecipeBook(
  config?: MutationConfig<typeof requestAccessToRecipeBook>,
) {
  return useMutation(requestAccessToRecipeBookMutationOptions(useQueryClient(), config));
}

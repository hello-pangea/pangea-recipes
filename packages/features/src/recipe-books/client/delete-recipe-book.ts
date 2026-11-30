import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { deleteRecipeBookContract } from '../contracts/delete-recipe-book.ts';
import { recipeBookKeys } from './query-keys.ts';

const deleteRecipeBook = makeRequest(deleteRecipeBookContract);

export function deleteRecipeBookMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof deleteRecipeBook>,
) {
  return mutationOptions({
    mutationKey: recipeBookKeys.mutations.delete,
    ...config,
    mutationFn: deleteRecipeBook,
    onSuccess: async (data, variables, ...rest) => {
      queryClient.removeQueries({ queryKey: recipeBookKeys.detail(variables.params.id) });
      void queryClient.invalidateQueries({ queryKey: recipeBookKeys.lists() });
      await config?.onSuccess?.(data, variables, ...rest);
    },
  });
}

export function useDeleteRecipeBook(config?: MutationConfig<typeof deleteRecipeBook>) {
  return useMutation(deleteRecipeBookMutationOptions(useQueryClient(), config));
}

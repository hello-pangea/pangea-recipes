import type { QueryClient } from '@tanstack/react-query';
import { mutationOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { makeRequest } from '../../client/request.ts';
import type { MutationConfig } from '../../client/tanstack-query.ts';
import { deleteCanonicalIngredientContract } from '../contracts/delete-canonical-ingredient.ts';
import { canonicalIngredientKeys } from './query-keys.ts';

const deleteCanonicalIngredient = makeRequest(deleteCanonicalIngredientContract);

export function deleteCanonicalIngredientMutationOptions(
  queryClient: QueryClient,
  config?: MutationConfig<typeof deleteCanonicalIngredient>,
) {
  return mutationOptions({
    mutationKey: canonicalIngredientKeys.mutations.delete,
    ...config,
    mutationFn: deleteCanonicalIngredient,
    onSuccess: async (data, variables, ...rest) => {
      queryClient.removeQueries({ queryKey: canonicalIngredientKeys.detail(variables.params.id) });
      void queryClient.invalidateQueries({ queryKey: canonicalIngredientKeys.list() });
      await config?.onSuccess?.(data, variables, ...rest);
    },
  });
}

export function useDeleteCanonicalIngredient(
  config?: MutationConfig<typeof deleteCanonicalIngredient>,
) {
  return useMutation(deleteCanonicalIngredientMutationOptions(useQueryClient(), config));
}
